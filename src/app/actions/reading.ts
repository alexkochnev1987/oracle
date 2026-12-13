"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { analyzeUserImage } from "@/lib/openai";
import { isUserAllowedForAI } from "@/lib/ai-whitelist";
import { revalidatePath } from "next/cache";
import { randomUUID } from "crypto";
import { getCardById, formatCardsForPrompt } from "@/lib/tarot-cards";
import { parseDateString } from "@/lib/date-validation";
import {
  getTranslations,
  type Locale,
  defaultLocale,
  locales,
} from "@/lib/i18n";
import { uploadImageToS3 } from "@/lib/s3";
import { isDashboardReadingId } from "@/lib/reading-stream";
import { tarotReadersConfig } from "@/lib/tarot-readers";
import { validateQrToken } from "./qr";

export async function createReading(formData: FormData) {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return { success: false as const, code: "generation_failed" as const };

    const id = formData.get("id");
    const question = formData.get("question");
    const localeValue = formData.get("locale");
    const locale = locales.includes(localeValue as Locale) ? localeValue as Locale : defaultLocale;
    const tarotReaderId = String(formData.get("tarotReaderId") ?? "");
    const cardSelectionMode = formData.get("cardSelectionMode") === "manual" ? "manual" : "random";
    const selectedCards: unknown = JSON.parse(String(formData.get("selectedCards") ?? "null"));

    if (
      typeof id !== "string" ||
      !isDashboardReadingId(id) ||
      typeof question !== "string" ||
      !question.trim() ||
      !Array.isArray(selectedCards) ||
      selectedCards.length !== 3 ||
      new Set(selectedCards).size !== 3 ||
      selectedCards.some((card) => typeof card !== "string" || !getCardById(card)) ||
      !tarotReadersConfig.some((reader) => reader.id === tarotReaderId)
    ) {
      return { success: false as const, code: "generation_failed" as const };
    }

    // Reuse the same draft if the browser did not receive the creation response.
    const existing = await prisma.reading.findUnique({ where: { id }, select: { userId: true } });
    if (existing && existing.userId !== userId) {
      return { success: false as const, code: "generation_failed" as const };
    }
    if (existing) return { success: true as const, readingId: id };

    if (!isUserAllowedForAI(session.user.email) && (session.user.credits ?? 0) < 1) {
      return { success: false as const, code: "insufficient_credits" as const };
    }

    const birthDate = String(formData.get("birthDate") ?? "").trim();
    const parsedDate = birthDate ? parseDateString(birthDate) : null;
    const photo = formData.get("userImage");
    const image = typeof photo === "string" && photo ? photo : null;
    const [imageUrl, imageAnalysisResult] = image
      ? await Promise.all([uploadImageToS3(image, userId, id), analyzeUserImage(image, locale)])
      : [null, null];

    const draft = await prisma.reading.upsert({
      where: { id },
      update: {},
      create: {
        id,
        userId,
        question: question.trim(),
        birthDate: parsedDate,
        predictionText: "",
        userImageUrl: imageUrl,
        selectedCards,
        cardSelectionMode,
        tarotReaderId,
        shareToken: randomUUID(),
      },
      select: { userId: true },
    });

    if (draft.userId !== userId) {
      return { success: false as const, code: "generation_failed" as const };
    }

    return { success: true as const, readingId: id, imageAnalysisResult };
  } catch (error) {
    console.error("Error creating reading draft:", error);
    return { success: false as const, code: "generation_failed" as const };
  }
}

export async function createReadingFromQr(formData: FormData, qrToken: string) {
  try {
    // Validate QR token first
    const tokenValidation = await validateQrToken(qrToken);

    if (!tokenValidation.success || !tokenValidation.qrCode) {
      throw new Error(
        tokenValidation.error || "Invalid or expired QR code token"
      );
    }

    const qrCode = tokenValidation.qrCode;
    const userId = qrCode.userId;

    // Get form data
    const userImageBase64 = formData.get("userImage") as string | null;
    const selectedCardsJson = formData.get("selectedCards") as string | null;
    const cardSelectionMode = "random"; // Always random for QR form
    const birthDate = formData.get("birthDate") as string;
    const question = formData.get("question") as string;
    const tarotReaderId =
      (formData.get("tarotReaderId") as string) || "default";
    const localeValue = formData.get("locale") as string;
    const locale: Locale = (locales as readonly string[]).includes(localeValue)
      ? (localeValue as Locale)
      : defaultLocale;

    // Check if QR code creator is in whitelist (unlimited credits)
    const qrCodeCreator = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, credits: true },
    });

    if (!qrCodeCreator) {
      throw new Error("QR code creator not found");
    }

    const isWhitelisted = isUserAllowedForAI(qrCodeCreator.email);

    // Track whether QR code creator has credits for AI access
    let hasCredits = false;

    // Check credits only if not in whitelist
    if (!isWhitelisted) {
      if (qrCodeCreator.credits < 1) {
        throw new Error(
          getTranslations(locale).common.insufficientCreditsPurchase
        );
      }
      hasCredits = true;
    } else {
      hasCredits = true;
    }

    // Validate required fields
    if (!question) {
      throw new Error("Missing required fields");
    }

    // Validate that 3 cards are selected
    const t = getTranslations(locale as Locale);
    if (!selectedCardsJson) {
      throw new Error(t.common.pleaseSelect3Cards);
    }

    const selectedCardsArray = JSON.parse(selectedCardsJson) as string[];
    if (selectedCardsArray.length !== 3) {
      throw new Error(t.common.pleaseSelectExactly3Cards);
    }

    // Parse date from dd-mm-yy format (only if birthDate is provided)
    let parsedDate: Date | null = null;

    if (birthDate && birthDate.trim().length > 0) {
      try {
        parsedDate = parseDateString(birthDate);
      } catch (error) {
        throw new Error(
          error instanceof Error
            ? error.message
            : "Invalid date format. Please use dd-mm-yy format"
        );
      }
    }

    // Generate unique share token for public access
    const shareToken = randomUUID();

    // Check if QR code creator is allowed to use AI
    const isAllowed = isWhitelisted || hasCredits;

    // Prepare image data
    const formatImageBase64 = (base64: string): string => {
      if (base64.startsWith("data:image/")) {
        return base64;
      }
      return `data:image/jpeg;base64,${base64}`;
    };

    const formattedUserImage = userImageBase64
      ? formatImageBase64(userImageBase64)
      : undefined;

    // Parse selected cards and get their names
    const cards = selectedCardsArray
      .map((cardId) => getCardById(cardId))
      .filter((card) => card !== undefined);
    const selectedCardsNames = formatCardsForPrompt(cards as any[], locale);

    // Parallel execution: Upload to S3 and analyze image in GPT simultaneously
    let s3Url: string | null = null;
    let imageAnalysisResult: string | null = null;

    if (formattedUserImage && isAllowed) {
      const [uploadResult, analysisResult] = await Promise.all([
        uploadImageToS3(userImageBase64!, userId).catch((error) => {
          console.error("S3 upload failed:", error);
          return null;
        }),
        analyzeUserImage(formattedUserImage, locale).catch((error) => {
          console.error("Image analysis failed:", error);
          return null;
        }),
      ]);

      s3Url = uploadResult;
      imageAnalysisResult = analysisResult;
    } else if (formattedUserImage && !isAllowed) {
      s3Url = await uploadImageToS3(userImageBase64!, userId).catch((error) => {
        console.error("S3 upload failed:", error);
        return null;
      });
    }

    // Save to database with qrCodeId
    const reading = await prisma.reading.create({
      data: {
        userId, // QR code creator's ID
        question,
        birthDate: parsedDate,
        predictionText: "", // Empty initially, will be filled during streaming
        userImageUrl: s3Url,
        cardsImageUrl: null,
        selectedCards: selectedCardsArray,
        cardSelectionMode,
        tarotReaderId,
        shareToken,
        qrCodeId: qrCode.id, // Link reading to QR code
      },
    });

    // Update QR code usage count
    await prisma.qrCode.update({
      where: { id: qrCode.id },
      data: {
        currentUses: {
          increment: 1,
        },
        // Deactivate if max uses reached
        isActive:
          qrCode.currentUses + 1 < qrCode.maxUses ? qrCode.isActive : false,
      },
    });

    // Deduct credit from QR code creator only if not in whitelist
    if (!isWhitelisted) {
      await prisma.user.update({
        where: { id: userId },
        data: {
          credits: {
            decrement: 1,
          },
        },
      });
    }

    revalidatePath("/readings");
    revalidatePath("/qr");

    return {
      success: true,
      readingId: reading.id,
      shareToken: reading.shareToken,
      imageAnalysisResult: imageAnalysisResult || null,
      isAllowed,
    };
  } catch (error) {
    console.error("Error creating reading from QR:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to create reading from QR",
    };
  }
}

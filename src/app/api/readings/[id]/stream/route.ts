import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createTarotReadingStream } from "@/lib/openai";
import { isUserAllowedForAI } from "@/lib/ai-whitelist";
import { formatDateForAI } from "@/lib/date-validation";
import { getCardById, formatCardsForPrompt } from "@/lib/tarot-cards";
import { type TarotReaderId } from "@/lib/tarot-readers";
import { type Locale, defaultLocale, locales } from "@/lib/i18n";
import { completeReading, InsufficientReadingCredits } from "@/lib/complete-reading";
import { isDashboardReadingId, type ReadingEvent } from "@/lib/reading-stream";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const reading = isDashboardReadingId(id)
      ? await prisma.reading.findFirst({ where: { id, userId, qrCodeId: null } })
      : null;
    if (!reading) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const body = await request.json().catch(() => null);
    const locale: Locale = locales.includes(body?.locale) ? body.locale : defaultLocale;
    const analysis = typeof body?.imageAnalysisResult === "string"
      ? body.imageAnalysisResult.slice(0, 4000)
      : undefined;
    const free = isUserAllowedForAI(session.user.email);
    const credits = session.user.credits ?? 0;
    const encoder = new TextEncoder();
    const abort = new AbortController();
    const signal = AbortSignal.any([request.signal, abort.signal]);

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (event: ReadingEvent) => {
          if (!signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
        };

        try {
          if (reading.predictionText.trim()) {
            send({ type: "complete", text: reading.predictionText, credits });
            return;
          }
          if (!free && credits < 1) throw new InsufficientReadingCredits();

          const cardIds = Array.isArray(reading.selectedCards) ? reading.selectedCards : [];
          const cards = cardIds
            .map((cardId) => typeof cardId === "string" ? getCardById(cardId) : undefined)
            .filter((card) => card !== undefined);
          let text = "";

          for await (const chunk of createTarotReadingStream({
            imageAnalysisResult: analysis,
            selectedCardsNames: formatCardsForPrompt(cards, locale),
            birthDate: reading.birthDate ? formatDateForAI(reading.birthDate) : undefined,
            question: reading.question,
            tarotReaderId: reading.tarotReaderId as TarotReaderId,
            locale,
          }, signal)) {
            signal.throwIfAborted();
            text += chunk;
            send({ type: "delta", text: chunk });
          }

          signal.throwIfAborted();
          const result = await completeReading(prisma, { id, userId, text, free });
          send({ type: "complete", ...result });
        } catch (error) {
          if (signal.aborted) return;
          const insufficient = error instanceof InsufficientReadingCredits;
          if (!insufficient) console.error("Oracle generation failed:", error);
          send({ type: "error", code: insufficient ? "insufficient_credits" : "generation_failed" });
        } finally {
          if (!abort.signal.aborted) controller.close();
        }
      },
      cancel() {
        abort.abort();
      },
    });

    return new Response(stream, {
      headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Error starting Oracle generation:", error);
    return NextResponse.json({ error: "Could not start generation" }, { status: 500 });
  }
}

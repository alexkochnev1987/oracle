import OpenAI from "openai";
import { readPartialAskAnswer } from "./ask-stream-text";
import type { TarotCard } from "./tarot-cards";
import { TarotReaderId } from "./tarot-readers";
import { getTarotReader } from "./get-tarot-reader";
import { type Locale } from "./i18n";
import { buildReadingPrompt } from "./reading-prompt-builder";
import { askSpreadReadingSchema, askSpreadSystemPrompt, buildAskSpreadInput, buildSpreadInput, spreadReadingSchema, spreadSystemPrompt } from "./spread-reading";
import { loadImageAnalysisPromptTemplate } from "./oracle-prompt-loader";

// Lazy initialization of OpenAI client to avoid errors during build
let openaiInstance: OpenAI | null = null;

function getOpenAIClient(): OpenAI {
  if (!openaiInstance) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error(
        "OPENAI_API_KEY is not set. Please provide it in your environment variables."
      );
    }
    openaiInstance = new OpenAI({
      apiKey,
    });
  }
  return openaiInstance;
}

/**
 * Analyzes a user image and returns a textual description.
 * This is the first step in the two-step process for creating readings with images.
 * @param userImageBase64 - Base64 encoded image (with or without data URI prefix)
 * @param locale - Locale for the prompt
 * @returns Textual description of the image, or null if analysis fails
 */
export async function analyzeUserImage(
  userImageBase64: string,
  locale: Locale
): Promise<string | null> {
  try {
    const template = await loadImageAnalysisPromptTemplate();

    // Ensure image is in correct format for OpenAI API
    const formatImageBase64 = (base64: string): string => {
      if (base64.startsWith("data:image/")) {
        return base64;
      }
      return `data:image/jpeg;base64,${base64}`;
    };

    const formattedImage = formatImageBase64(userImageBase64);

    const openai = getOpenAIClient();
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: template,
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Describe the user's photo",
            },
            {
              type: "image_url",
              image_url: {
                url: formattedImage,
                detail: "low",
              },
            },
          ],
        },
      ],
      max_tokens: 500,
      temperature: 0.7,
    });

    const analysisText = response.choices[0]?.message?.content || "";

    if (!analysisText) {
      console.warn("Image analysis returned empty response");
      return null;
    }

    console.log("Image analysis result:", analysisText);
    return analysisText;
  } catch (error) {
    console.error("Error analyzing user image:", error);
    return null;
  }
}

export interface CreateReadingParams {
  userImageBase64?: string;
  imageAnalysisResult?: string; // Pre-analyzed image result to avoid duplicate analysis
  selectedCardsNames?: string;
  selectedCards?: readonly TarotCard[];
  birthDate?: string;
  question: string;
  tarotReaderId: TarotReaderId;
  locale: Locale;
}

function readingModelOptions() {
  const model = process.env.ORACLE_READING_MODEL?.trim() || "gpt-6.1-terra";
  return model === "gpt-4o-mini"
    ? { model, max_tokens: 1000, temperature: 0.8 }
    : { model, max_completion_tokens: 1400, reasoning_effort: "low" as const };
}

export async function createTarotReading({
  userImageBase64,
  imageAnalysisResult: providedImageAnalysisResult,
  selectedCardsNames,
  selectedCards,
  birthDate,
  question,
  tarotReaderId,
  locale,
}: CreateReadingParams): Promise<string> {
  // Step 1: Analyze image if provided and not already analyzed
  let imageAnalysisResult: string | null = providedImageAnalysisResult || null;
  if (userImageBase64 && !imageAnalysisResult) {
    try {
      console.log("Starting image analysis...");
      imageAnalysisResult = await analyzeUserImage(userImageBase64, locale);
      if (!imageAnalysisResult) {
        console.warn(
          "Image analysis returned null, continuing without photo analysis"
        );
      } else {
        console.log("Image analysis completed successfully");
      }
    } catch (error) {
      console.warn(
        "Image analysis failed, continuing without photo:",
        error instanceof Error ? error.message : error
      );
      // Continue without photo - not critical for prediction
    }
  } else if (imageAnalysisResult) {
    console.log("Using pre-analyzed image result");
  }

  // Get localized tarot reader
  const reader = await getTarotReader(tarotReaderId, locale);

  // Step 2: Build reading prompt with image analysis result (if available)
  // Note: We pass userImageBase64 only if imageAnalysisResult is null (fallback to old behavior)
  // Otherwise, we use imageAnalysisResult which contains the textual description
  const textPrompt = await buildReadingPrompt({
    birthDate,
    question,
    userImageBase64: imageAnalysisResult ? undefined : userImageBase64,
    imageAnalysisResult: imageAnalysisResult || undefined,
    selectedCardsNames,
    selectedCards,
    locale,
  });

  // Step 3: Create prediction request (text-only, no image)
  // The image analysis result is already included in the text prompt

  const openai = getOpenAIClient();
  const response = await openai.chat.completions.create({
    ...readingModelOptions(),
    messages: [
      {
        role: "system",
        content: reader,
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: textPrompt,
          },
        ],
      },
    ],
  });

  const predictionText = response.choices[0]?.message?.content || "";

  if (!predictionText) {
    throw new Error("Failed to generate prediction");
  }

  return predictionText;
}

/**
 * Creates a streaming tarot reading using OpenAI streaming API.
 * Returns an async iterable that yields text chunks as they are generated.
 * @param params - Reading parameters
 * @returns AsyncIterable that yields text chunks
 */
export async function* createTarotReadingStream({
  userImageBase64,
  imageAnalysisResult: providedImageAnalysisResult,
  selectedCardsNames,
  selectedCards,
  birthDate,
  question,
  tarotReaderId,
  locale,
}: CreateReadingParams, signal?: AbortSignal): AsyncGenerator<string, void, unknown> {
  // Step 1: Analyze image if provided and not already analyzed
  let imageAnalysisResult: string | null = providedImageAnalysisResult || null;
  if (userImageBase64 && !imageAnalysisResult) {
    try {
      console.log("Starting image analysis...");
      imageAnalysisResult = await analyzeUserImage(userImageBase64, locale);
      if (!imageAnalysisResult) {
        console.warn(
          "Image analysis returned null, continuing without photo analysis"
        );
      } else {
        console.log("Image analysis completed successfully");
      }
    } catch (error) {
      console.warn(
        "Image analysis failed, continuing without photo:",
        error instanceof Error ? error.message : error
      );
      // Continue without photo - not critical for prediction
    }
  } else if (imageAnalysisResult) {
    console.log("Using pre-analyzed image result");
  }

  // Get localized tarot reader
  const reader = await getTarotReader(tarotReaderId, locale);

  // Step 2: Build reading prompt with image analysis result (if available)
  const textPrompt = await buildReadingPrompt({
    birthDate,
    question,
    userImageBase64: imageAnalysisResult ? undefined : userImageBase64,
    imageAnalysisResult: imageAnalysisResult || undefined,
    selectedCardsNames,
    selectedCards,
    locale,
  });

  // Step 3: Create streaming prediction request

  const openai = getOpenAIClient();
  const stream = await openai.chat.completions.create({
    ...readingModelOptions(),
    messages: [
      {
        role: "system",
        content: reader,
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: textPrompt,
          },
        ],
      },
    ],
    stream: true,
  }, { signal });

  let finished = false;
  for await (const chunk of stream) {
    const choice = chunk.choices[0];
    if (choice?.finish_reason === "stop") finished = true;
    const content = choice?.delta?.content || "";
    if (content) {
      yield content;
    }
  }
  if (signal && !finished) throw new Error("Oracle model did not complete the reading");
}

export async function createSpreadReading(question: string, cards: readonly TarotCard[], signal?: AbortSignal) {
  return requestSpreadReading(spreadSystemPrompt, buildSpreadInput(question, cards), spreadReadingSchema.parse, signal);
}

export async function createAskReading(question: string, cards: readonly TarotCard[], signal?: AbortSignal) {
  return requestSpreadReading(askSpreadSystemPrompt, buildAskSpreadInput(question, cards), askSpreadReadingSchema.parse, signal);
}

async function requestSpreadReading<T>(prompt: string, input: string, parse: (value: unknown) => T, signal?: AbortSignal) {
  const response = await getOpenAIClient().chat.completions.create({
    ...readingModelOptions(),
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: prompt },
      { role: "user", content: input },
    ],
  }, { timeout: 40_000, maxRetries: 0, signal });
  const result = response.choices[0];
  const content = result?.message.content;
  if (result?.finish_reason !== "stop" || !content) {
    throw new Error("Spread generation did not finish");
  }
  return parse(JSON.parse(content));
}

/** Preview the direct answer as the provider emits it; validate the complete
 * reading before the caller can persist it or charge a credit. */
export async function createAskReadingStream(
  question: string,
  cards: readonly TarotCard[],
  onDelta: (text: string) => void,
  signal?: AbortSignal,
) {
  const stream = await getOpenAIClient().chat.completions.create({
    ...readingModelOptions(),
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: askSpreadSystemPrompt },
      { role: "user", content: buildAskSpreadInput(question, cards) },
    ],
    stream: true,
  }, { timeout: 40_000, maxRetries: 0, signal });

  let json = "";
  let sent = "";
  let stopped = false;
  for await (const chunk of stream) {
    const choice = chunk.choices[0];
    if (choice?.finish_reason === "stop") stopped = true;
    if (!choice?.delta?.content) continue;
    json += choice.delta.content;
    if (json.length > 32_000) throw new Error("Spread response too long");
    const answer = readPartialAskAnswer(json).slice(0, 750);
    if (answer.length > sent.length && answer.startsWith(sent)) {
      onDelta(answer.slice(sent.length));
      sent = answer;
    }
  }
  if (!stopped || signal?.aborted) throw new Error("Spread stream did not finish");
  // JSON mode does not enforce key order. Valid reordered output still returns
  // as a complete reading; only the early preview requires grounding first.
  return askSpreadReadingSchema.parse(JSON.parse(json));
}

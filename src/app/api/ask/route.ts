import { Prisma } from "@prisma/client";
import { askInput, askReadingId, formatAskReading, resolveAskCards } from "@/lib/ask-reading";
import { auth } from "@/lib/auth";
import { InsufficientReadingCredits } from "@/lib/complete-reading";
import { createAskReadingStream, createSpreadReading } from "@/lib/openai";
import { prisma } from "@/lib/prisma";

export const maxDuration = 60;
const headers = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const sessionUserId = (await auth())?.user?.id;
  if (!sessionUserId) return Response.json({ error: "Сначала войди в аккаунт." }, { status: 401, headers });

  const userId = sessionUserId;
  const input = askInput.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "Проверь вопрос и карты." }, { status: 400, headers });
  const { question, cardIds, requestId } = input.data;
  const resolvedCards = resolveAskCards(cardIds);
  if (!resolvedCards) return Response.json({ error: "Неизвестные карты." }, { status: 400, headers });

  const cards = resolvedCards;
  const id = askReadingId(userId, requestId);
  const existing = () => prisma.reading.findFirst({
    where: { id, userId },
    select: { predictionText: true, question: true, selectedCards: true },
  });
  const readCredits = async () => (await prisma.user.findUnique({
    where: { id: userId }, select: { credits: true },
  }))?.credits ?? 0;
  const readResult = async (result: NonNullable<Awaited<ReturnType<typeof existing>>>) => {
    if (result.question !== question || JSON.stringify(result.selectedCards) !== JSON.stringify(cardIds)) {
      throw new Error("Spread request payload changed");
    }
    return { id, text: result.predictionText, credits: await readCredits() };
  };

  const wantsStream = request.headers.get("Accept")?.includes("application/x-ndjson");
  async function saveReading(text: string) {
    return await prisma.$transaction(async (tx) => {
      // Save and debit together; a duplicate request cannot create or charge twice.
      await tx.reading.create({
        data: { id, userId, question, predictionText: text, selectedCards: cardIds, cardSelectionMode: "random", tarotReaderId: "three-card-spread" },
      });
      const debit = await tx.user.updateMany({
        where: { id: userId, credits: { gte: 1 } },
        data: { credits: { decrement: 1 } },
      });
      if (!debit.count) throw new InsufficientReadingCredits();
      const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { credits: true } });
      return { id, text, credits: user.credits };
    });
  }

  try {
    const saved = await existing();
    if (saved && (saved.question !== question || JSON.stringify(saved.selectedCards) !== JSON.stringify(cardIds))) {
      return Response.json({ error: "Этот запрос уже использован для другого расклада." }, { status: 409, headers });
    }
    if (!saved && (await readCredits()) < 1) throw new InsufficientReadingCredits();

    async function run(onDelta: ((text: string) => void) | null, signal: AbortSignal) {
      if (saved) return readResult(saved);
      const reading = onDelta
        ? await createAskReadingStream(question, cards, onDelta, signal)
        : await createSpreadReading(question, cards, signal);
      if (signal.aborted) throw new Error("Reading canceled");
      try {
        return await saveReading(formatAskReading(reading, cards));
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
          const winner = await existing();
          if (winner) return readResult(winner);
        }
        throw error;
      }
    }

    if (!wantsStream) return Response.json(await run(null, request.signal), { headers });

    const connection = new AbortController();
    const signal = AbortSignal.any([request.signal, connection.signal, AbortSignal.timeout(48_000)]);
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      async start(controller) {
        function send(event: object) {
          if (!connection.signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
        }
        try {
          const result = await run((text) => send({ type: "delta", text }), signal);
          send({ type: "complete", ...result });
        } catch (error) {
          send({ type: "error", code: error instanceof InsufficientReadingCredits ? "insufficient_credits" : "generation_failed" });
        } finally {
          if (!connection.signal.aborted) controller.close();
        }
      },
      cancel() { connection.abort(); },
    });
    return new Response(body, {
      headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store, no-transform", "X-Accel-Buffering": "no" },
    });
  } catch (error) {
    if (error instanceof InsufficientReadingCredits) {
      return Response.json({ error: "Не хватает кредитов. Для расклада нужен 1 кредит." }, { status: 402, headers });
    }
    return Response.json({ error: "Не удалось получить расклад. Попробуй ещё раз." }, { status: 502, headers });
  }
}

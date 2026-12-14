import { Prisma } from "@prisma/client";
import { askInput, askReadingId, formatAskReading, resolveAskCards } from "@/lib/ask-reading";
import { auth } from "@/lib/auth";
import { InsufficientReadingCredits } from "@/lib/complete-reading";
import { createSpreadReading } from "@/lib/openai";
import { prisma } from "@/lib/prisma";

export const maxDuration = 60;
const headers = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const userId = (await auth())?.user?.id;
  if (!userId) return Response.json({ error: "Сначала войди в аккаунт." }, { status: 401, headers });

  const input = askInput.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "Проверь вопрос и карты." }, { status: 400, headers });
  const { question, cardIds, requestId } = input.data;
  const cards = resolveAskCards(cardIds);
  if (!cards) return Response.json({ error: "Неизвестные карты." }, { status: 400, headers });

  const id = askReadingId(userId, requestId);
  const existing = () => prisma.reading.findFirst({
    where: { id, userId },
    select: { predictionText: true, question: true, selectedCards: true },
  });
  const readCredits = async () => (await prisma.user.findUnique({
    where: { id: userId }, select: { credits: true },
  }))?.credits ?? 0;
  const replay = async (result: NonNullable<Awaited<ReturnType<typeof existing>>>) => {
    if (result.question !== question || JSON.stringify(result.selectedCards) !== JSON.stringify(cardIds)) {
      return Response.json({ error: "Этот запрос уже использован для другого расклада." }, { status: 409, headers });
    }
    return Response.json({ id, text: result.predictionText, credits: await readCredits() }, { headers });
  };

  try {
    const saved = await existing();
    if (saved) return await replay(saved);
    if ((await readCredits()) < 1) throw new InsufficientReadingCredits();

    const text = formatAskReading(await createSpreadReading(question, cards, request.signal), cards);
    const result = await prisma.$transaction(async (tx) => {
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
    return Response.json(result, { headers });
  } catch (error) {
    if (error instanceof InsufficientReadingCredits) {
      return Response.json({ error: "Не хватает кредитов. Для расклада нужен 1 кредит." }, { status: 402, headers });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const saved = await existing();
      if (saved) return await replay(saved);
    }
    return Response.json({ error: "Не удалось получить расклад. Попробуй ещё раз." }, { status: 502, headers });
  }
}

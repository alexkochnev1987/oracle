import type { PrismaClient } from "@prisma/client";

export class InsufficientReadingCredits extends Error {}

export async function completeReading(
  db: PrismaClient,
  input: { id: string; userId: string; text: string; free: boolean },
) {
  const { id, userId, text, free } = input;
  if (!text.trim()) throw new Error("Cannot save an empty reading");

  return db.$transaction(async (tx) => {
    // Claim completion once. A competing transaction replays the committed result.
    const saved = await tx.reading.updateMany({
      where: { id, userId, qrCodeId: null, predictionText: "" },
      data: { predictionText: text },
    });

    if (saved.count && !free) {
      const debit = await tx.user.updateMany({
        where: { id: userId, credits: { gte: 1 } },
        data: { credits: { decrement: 1 } },
      });
      if (!debit.count) throw new InsufficientReadingCredits();
    }

    const reading = await tx.reading.findFirstOrThrow({
      where: { id, userId, qrCodeId: null },
      select: { predictionText: true },
    });
    const user = await tx.user.findUniqueOrThrow({
      where: { id: userId },
      select: { credits: true },
    });
    return { text: reading.predictionText, credits: user.credits };
  }, { isolationLevel: "ReadCommitted" });
}

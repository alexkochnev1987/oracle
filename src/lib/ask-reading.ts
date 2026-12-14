import { createHash } from "node:crypto";
import { z } from "zod";
import { getCardById } from "./tarot-cards";
import { spreadPositions } from "./spread-lab-questions";
import type { SpreadReading } from "./spread-reading";
import type { TarotCard } from "./tarot-cards";

const cardId = z.string().min(1).max(40);
export const askInput = z.object({
  requestId: z.string().uuid(),
  question: z.string().trim().min(3).max(500),
  cardIds: z.tuple([cardId, cardId, cardId]).refine((ids) => new Set(ids).size === 3),
}).strict();

export function resolveAskCards(ids: readonly string[]) {
  const cards = ids.map(getCardById);
  return cards.every((card): card is TarotCard => !!card?.imageUrl) ? cards : null;
}

export function askReadingId(userId: string, requestId: string) {
  return "ask_" + createHash("sha256").update(JSON.stringify([userId, requestId])).digest("hex");
}

export function formatAskReading(reading: SpreadReading, cards: readonly TarotCard[]) {
  return [
    reading.answer,
    "<!-- oracle:details -->",
    ...reading.cards.map((detail, index) => `**${spreadPositions[index]} · ${cards[index].name.ru}**\n\n${detail}`),
    `**Почему такой вывод**\n\n${reading.synthesis}`,
  ].join("\n\n");
}

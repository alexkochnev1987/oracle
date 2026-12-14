import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { TarotCard } from "./tarot-cards";

export function matchesTelegramSecret(supplied: string | null, expected?: string) {
  if (!supplied || !expected) return false;
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

const update = z.object({
  update_id: z.number().int().nonnegative().safe(),
  message: z.object({
    chat: z.object({ id: z.number().int().positive().safe(), type: z.literal("private") }),
    text: z.string().trim().min(1),
  }),
});

export function getTelegramQuestion(body: unknown, configured?: string) {
  const match = update.safeParse(body);
  if (!match.success) return null;
  const { update_id, message } = match.data;
  if (!configured?.split(",").some((id) => id.trim() === String(message.chat.id))) return null;
  return { updateId: update_id, chatId: message.chat.id, text: message.text };
}

export function buildTelegramAlbum(cards: readonly TarotCard[], baseUrl: string) {
  return cards.map((card, index) => {
    if (!card.imageUrl) throw new Error("Missing card image");
    return { type: "photo" as const, media: new URL(card.imageUrl, baseUrl).href, caption: `${index + 1}. ${card.name.ru}` };
  });
}

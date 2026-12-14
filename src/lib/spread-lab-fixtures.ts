import { getCardById } from "./tarot-cards";

export const labSpreads = [
  { id: "move", name: "Движение", cards: ["minor-cups-8", "major-7", "minor-pentacles-1"] },
  { id: "pause", name: "Пауза", cards: ["minor-swords-2", "major-18", "minor-pentacles-4"] },
  { id: "finish", name: "Завершение", cards: ["major-19", "minor-pentacles-14", "major-21"] },
  { id: "learn", name: "Обучение", cards: ["major-9", "minor-pentacles-8", "major-5"] },
  { id: "adjust", name: "Пересмотр", cards: ["major-16", "minor-swords-11", "major-14"] },
] as const;

export function resolveLabCards(id: string) {
  const spread = labSpreads.find((s) => s.id === id);
  if (!spread) return null;
  return spread.cards.map((id) => {
    const card = getCardById(id);
    if (!card) throw new Error("Unknown lab card: " + id);
    return card;
  });
}

import type { TarotCard } from "./tarot-cards";

export type CardDirection = "begin" | "move" | "connect" | "build" | "enjoy" | "hold" | "pause" | "clarify" | "adjust" | "release" | "strain" | "complete" | "reflect";

// Editorial directions indexed by the same card numbers as tarot-card-context.
// These are symbolic choices for this app, not universal yes/no labels.
const major = [
  "begin", "move", "reflect", "build", "hold", "build", "connect", "move",
  "adjust", "reflect", "adjust", "clarify", "pause", "release", "adjust",
  "strain", "release", "begin", "clarify", "enjoy", "clarify", "complete",
] as const satisfies readonly CardDirection[];

const minor = {
  cups: ["begin", "connect", "connect", "reflect", "release", "connect", "clarify", "release", "enjoy", "connect", "begin", "connect", "connect", "adjust"],
  pentacles: ["build", "adjust", "build", "hold", "strain", "connect", "pause", "build", "hold", "hold", "build", "build", "build", "hold"],
  swords: ["clarify", "clarify", "strain", "pause", "strain", "release", "clarify", "clarify", "strain", "release", "clarify", "move", "hold", "clarify"],
  wands: ["begin", "clarify", "move", "enjoy", "strain", "enjoy", "hold", "move", "adjust", "strain", "begin", "move", "move", "move"],
} as const satisfies Record<NonNullable<TarotCard["suit"]>, readonly CardDirection[]>;

export function getCardDirection(card: TarotCard): CardDirection {
  const number = card.number;
  const signal = number === undefined ? undefined : card.arcana === "major"
    ? major[number]
    : card.suit ? minor[card.suit][number - 1] : undefined;
  if (!signal) throw new Error("Missing editorial direction for " + card.id);
  return signal;
}

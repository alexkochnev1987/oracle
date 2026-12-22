import { getCardDirection, type CardDirection } from "./card-directions";
import type { Locale } from "./i18n";
import { getCardName, type TarotCard } from "./tarot-cards";

const themes = {
  begin: "a fresh beginning with room to experiment",
  move: "building momentum around a direction worth pursuing",
  connect: "making room for trust, connection or mutual support",
  build: "giving a promising idea a tangible place in daily life",
  enjoy: "making room for pleasure, celebration and what restores energy",
  hold: "protecting what matters without closing off every alternative",
  pause: "recovery and room to breathe rather than taking on more",
  clarify: "sorting out what is real and what deserves a decision",
  adjust: "finding a sustainable balance through small changes",
  release: "making space for a different chapter by letting something go",
  strain: "recognising where old friction or burdens are asking for a different approach",
  complete: "bringing an unfinished chapter to a meaningful close",
  reflect: "finding one's own direction away from outside noise",
} satisfies Record<CardDirection, string>;

export function buildNewYearReadingPlan(cards: readonly TarotCard[], locale: Locale) {
  const [starting, turning, direction] = cards;
  // Legacy, names-only and incomplete saved readings keep the previous prompt.
  if (cards.length !== 3 || !starting || !turning || !direction
    || new Set(cards.map(({ id }) => id)).size !== 3) return undefined;

  const signals = cards.map(getCardDirection);
  return {
    themeOfYear: themes[signals[2]],
    startingThread: { card: getCardName(starting, locale), theme: themes[signals[0]] },
    turningPoint: { card: getCardName(turning, locale), theme: themes[signals[1]] },
    possibleDirection: { card: getCardName(direction, locale) },
  };
}

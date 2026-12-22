import type { TarotCard } from "./tarot-cards";

type Signal = keyof typeof directions;

const directions = {
  begin: "попробовать новое небольшим обратимым шагом",
  move: "перейти от раздумий к конкретному действию",
  connect: "сделать шаг навстречу или принять поддержку",
  build: "выбрать то, у чего есть практическое продолжение",
  enjoy: "дать место тому, что радует и прибавляет сил",
  hold: "пока сохранить опору или обозначить границу",
  pause: "отложить действие и дать себе восстановиться",
  clarify: "выяснить, чего не хватает для решения, прежде чем действовать",
  adjust: "найти промежуточный вариант или снизить нагрузку",
  release: "отпустить то, что больше не работает, и сменить курс",
  strain: "не усиливать конфликт или нагрузку тем же способом",
  complete: "довести начатое до целостного завершения",
  reflect: "отойти от шума и понять, чего хочешь на самом деле",
} as const;

// Editorial directions indexed by the same card numbers as tarot-card-context.
// These are symbolic choices for this app, not universal yes/no labels.
const major = [
  "begin", "move", "reflect", "build", "hold", "build", "connect", "move",
  "adjust", "reflect", "adjust", "clarify", "pause", "release", "adjust",
  "strain", "release", "begin", "clarify", "enjoy", "clarify", "complete",
] as const satisfies readonly Signal[];

const minor = {
  cups: ["begin", "connect", "connect", "reflect", "release", "connect", "clarify", "release", "enjoy", "connect", "begin", "connect", "connect", "adjust"],
  pentacles: ["build", "adjust", "build", "hold", "strain", "connect", "pause", "build", "hold", "hold", "build", "build", "build", "hold"],
  swords: ["clarify", "clarify", "strain", "pause", "strain", "release", "clarify", "clarify", "strain", "release", "clarify", "move", "hold", "clarify"],
  wands: ["begin", "clarify", "move", "enjoy", "strain", "enjoy", "hold", "move", "adjust", "strain", "begin", "move", "move", "move"],
} as const satisfies Record<NonNullable<TarotCard["suit"]>, readonly Signal[]>;

function signalFor(card: TarotCard): Signal {
  const number = card.number;
  const signal = number === undefined ? undefined : card.arcana === "major"
    ? major[number]
    : card.suit ? minor[card.suit][number - 1] : undefined;
  if (!signal) throw new Error("Missing editorial direction for " + card.id);
  return signal;
}

const forward = new Set<Signal>(["begin", "move", "connect", "build", "enjoy"]);
const caution = new Set<Signal>(["clarify", "strain", "hold", "pause", "reflect"]);

/** Position one supplies context; two changes how to read three, not its literal name.
 * The closing card supplies a direction, not a factual prediction. */
export function buildAskReadingPlan(cards: readonly TarotCard[]) {
  const [presentCard, hiddenCard, outcomeCard] = cards;
  if (cards.length !== 3 || !presentCard || !hiddenCard || !outcomeCard
    || new Set(cards.map(({ id }) => id)).size !== 3) {
    throw new Error("Expected three distinct cards");
  }

  const present = signalFor(presentCard);
  const hidden = signalFor(hiddenCard);
  const outcome = signalFor(outcomeCard);
  const mode = forward.has(outcome) && (caution.has(hidden) || caution.has(present)) ? "conditional"
    : outcome === "adjust" ? "measured"
    : caution.has(outcome) ? "cautious"
    : "directional";

  const condition = mode === "conditional"
    ? caution.has(hidden)
      ? { card: hiddenCard.name.ru, pointsTo: directions[hidden] }
      : { card: presentCard.name.ru, pointsTo: directions[present] }
    : undefined;

  return {
    mode,
    ...(condition && { condition }),
    direction: directions[outcome],
    context: { card: presentCard.name.ru, pointsTo: directions[present] },
    pivot: { card: hiddenCard.name.ru, pointsTo: directions[hidden] },
    conclusion: { card: outcomeCard.name.ru },
  };
}

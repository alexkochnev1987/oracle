import { getCardDirection, type CardDirection } from "./card-directions";
import type { TarotCard } from "./tarot-cards";

type Signal = CardDirection;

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
} as const satisfies Record<CardDirection, string>;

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

  const present = getCardDirection(presentCard);
  const hidden = getCardDirection(hiddenCard);
  const outcome = getCardDirection(outcomeCard);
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

import type { TarotReaderId } from "../../src/lib/tarot-readers";

type Spread = readonly [string, string, string];
interface EvalCase {
  id: string;
  split: "dev" | "holdout";
  voice: TarotReaderId;
  question: string;
  cards: Spread;
  contrast?: Spread;
}

export const cases: readonly EvalCase[] = [
  { id: "friend", split: "dev", voice: "astral-sorcerer", question: "Как написать другу после ссоры, если я всё ещё не согласен?", cards: ["major-1", "minor-pentacles-2", "minor-pentacles-7"] },
  { id: "rehearsal", split: "dev", voice: "astral-sorcerer", question: "Сегодня пойти на репетицию или закончить рисунок?", cards: ["minor-wands-7", "major-2", "minor-cups-3"], contrast: ["major-9", "minor-pentacles-8", "major-21"] },
  { id: "alarm", split: "dev", voice: "alien-seer", question: "Кто эффективнее будит утром: кот или будильник?", cards: ["major-5", "minor-wands-4", "minor-wands-5"] },
  { id: "january", split: "dev", voice: "cosmic-oracle", question: "На чём сосредоточиться в январе?", cards: ["minor-cups-10", "minor-swords-13", "minor-swords-1"] },
  { id: "python", split: "dev", voice: "mechanical-prophet", question: "В январе углубиться в Python или выпустить первую версию своего проекта?", cards: ["minor-cups-8", "major-21", "minor-swords-9"], contrast: ["major-9", "major-12", "major-14"] },
  { id: "delay", split: "dev", voice: "cosmic-oracle", question: "Я откладываю первый шаг в новом деле. Что может получиться завтра?", cards: ["major-3", "minor-cups-14", "minor-wands-1"] },
  { id: "lead", split: "holdout", voice: "mechanical-prophet", question: "Соглашаться ли на роль тимлида, если я хочу продолжать писать код?", cards: ["major-12", "major-20", "minor-wands-2"] },
  { id: "creative", split: "holdout", voice: "astral-sorcerer", question: "Что получится с творческим проектом, если у меня на него только один вечер в неделю?", cards: ["minor-pentacles-9", "minor-swords-6", "minor-pentacles-8"] },
  { id: "joy", split: "holdout", voice: "alien-seer", question: "Что может принести мне больше радости в новом году?", cards: ["minor-pentacles-12", "major-6", "major-1"] },
  { id: "talk", split: "holdout", voice: "mechanical-prophet", question: "Взяться за публичные выступления или научиться монтировать видео?", cards: ["minor-pentacles-7", "minor-cups-1", "major-2"] },
];

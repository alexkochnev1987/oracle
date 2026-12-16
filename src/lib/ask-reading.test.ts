import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { askInput, askReadingId, formatAskReading, resolveAskCards } from "./ask-reading";
import { splitReadingAnswer } from "./reading-answer";
import { askSpreadSystemPrompt, buildAskSpreadInput, spreadSystemPrompt } from "./spread-reading";
import { resolveLabCards } from "./spread-lab-fixtures";
import { spreadPositions } from "./spread-lab-questions";

test("the public flow accepts exactly three distinct pictured cards in draw order", () => {
  const valid = { requestId: randomUUID(), question: "  Как начать?  ", cardIds: ["major-3", "major-1", "major-2"] };
  assert.equal(askInput.parse(valid).question, "Как начать?");
  assert.deepEqual(resolveAskCards(valid.cardIds)?.map(({ id }) => id), valid.cardIds);
  assert.equal(askInput.safeParse({ ...valid, cardIds: ["major-1", "major-1", "major-2"] }).success, false);
  assert.equal(askInput.safeParse({ ...valid, cardIds: ["major-1", "major-2"] }).success, false);
  assert.equal(resolveAskCards(["major-1", "major-2", "unknown"]), null);
});

test("retries reuse the saved reading id, scoped to the signed-in user", () => {
  const requestId = randomUUID();
  assert.equal(askReadingId("user-a", requestId), askReadingId("user-a", requestId));
  assert.notEqual(askReadingId("user-a", requestId), askReadingId("user-b", requestId));
  assert.notEqual(askReadingId("user-a", requestId), askReadingId("user-a", randomUUID()));
});

test("the saved answer preserves the same card order and explains the combination", () => {
  const cards = resolveAskCards(["major-3", "major-1", "major-2"])!;
  const rendered = splitReadingAnswer(formatAskReading({
    answer: "Начни с небольшого шага.",
    cards: ["Первая трактовка", "Вторая трактовка", "Третья трактовка"],
    synthesis: "Карты дополняют друг друга.",
  }, cards));
  assert.equal(rendered.answer, "Начни с небольшого шага.");
  const positions = cards.map(({ name }) => rendered.details.indexOf(name.ru));
  assert.ok(positions[0] >= 0 && positions[0] < positions[1] && positions[1] < positions[2]);
  assert.match(rendered.details, /Почему такой вывод/);
});

test("ask sends the same question with distinct spread references bound to their drawn positions", () => {
  const question = "Стоит ли сейчас менять работу?";
  const move = resolveLabCards("move")!;
  const pause = resolveLabCards("pause")!;
  for (const cards of [move, pause, [...move].reverse()]) {
    const input = JSON.parse(buildAskSpreadInput(question, cards));
    assert.equal(input.question, question);
    assert.deepEqual(input.spread.map(({ position }: { position: string }) => position), spreadPositions);
    cards.forEach((card, index) => assert.equal(input.spread[index].card, card.name.ru));
  }
  assert.notEqual(buildAskSpreadInput(question, move), buildAskSpreadInput(question, pause));
  assert.match(askSpreadSystemPrompt, /\{"cards":.*"synthesis":.*"answer":/);
});

test("ask requests a card-grounded yes/no only for questions that can take one", () => {
  assert.match(askSpreadSystemPrompt, /«Да», «Нет», «Скорее да», «Скорее нет», «Да, если…», «Пока нет» или «По раскладу неясно»/);
  assert.match(askSpreadSystemPrompt, /какой смысл карты в её позиции склонил ответ/);
  assert.match(askSpreadSystemPrompt, /Для открытых вопросов отвечай прямо/);
  assert.match(askSpreadSystemPrompt, /Эти ограничения важнее формата ответа/);
  assert.doesNotMatch(spreadSystemPrompt, /По раскладу неясно/);
});

test("ask leaves an unresolved spread open and distinguishes warnings from guaranteed events", () => {
  assert.match(askSpreadSystemPrompt, /Если карты не дают перевеса или ясного условия, скажи «По раскладу неясно»/);
  assert.match(askSpreadSystemPrompt, /какие трактовки тянут в разные стороны/);
  assert.match(askSpreadSystemPrompt, /как возможный сценарий, а не как установленный факт или неизбежную беду/);
  assert.match(askSpreadSystemPrompt, /Не выводи из него буквальный арест, тюрьму, госпитализацию/);
});

test("ask requests clarification when food and alcohol would change the advice", () => {
  assert.match(askSpreadSystemPrompt, /добавка еды или алкоголя\), попроси уточнить/);
  assert.match(askSpreadSystemPrompt, /Карты не определяют безопасность ещё одной порции алкоголя/);
});

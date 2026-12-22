import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { askInput, askReadingId, resolveAskCards } from "./ask-reading";
import { askSpreadReadingSchema, askSpreadSystemPrompt, buildAskSpreadInput } from "./spread-reading";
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

test("ask accepts one narrative and rejects a separate card breakdown", () => {
  const reading = { answer: "Скорее да, если ты готов к переменам." };
  assert.deepEqual(askSpreadReadingSchema.parse(reading), reading);
  assert.equal(askSpreadReadingSchema.safeParse({ ...reading, cards: ["одна", "две", "три"] }).success, false);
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
  assert.match(askSpreadSystemPrompt, /\{"answer":/);
});

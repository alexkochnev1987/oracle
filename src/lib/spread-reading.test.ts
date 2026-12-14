import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { labSpreads, resolveLabCards } from "./spread-lab-fixtures";
import { labQuestions, spreadPositions } from "./spread-lab-questions";
import { isSpreadLabOwner } from "./spread-lab-access";
import { buildSpreadInput, formatTelegramSpread, spreadReadingSchema } from "./spread-reading";
import { buildTelegramAlbum, getTelegramQuestion, matchesTelegramSecret } from "./telegram-spread";

test("the 10×5 matrix has distinct questions and known, pictured cards in every position", () => {
  assert.equal(new Set(labQuestions).size, 10);
  assert.equal(new Set(labSpreads.map(s => s.id)).size, 5);
  const combinations = labQuestions.flatMap(question => labSpreads.map(({ id }) => {
    const cards = resolveLabCards(id)!;
    assert.equal(cards.length, 3);
    for (const card of cards) assert.ok(card.imageUrl && existsSync("public" + card.imageUrl), card.id);
    const input = JSON.parse(buildSpreadInput(question, cards));
    assert.equal(input.question, question);
    assert.deepEqual(input.positions, spreadPositions);
    for (const card of cards) assert.ok(input.references.includes(card.name.ru));
    return buildSpreadInput(question, cards);
  }));
  assert.equal(new Set(combinations).size, 50);
});

test("response requires three explanations; all three match the Telegram album order", () => {
  assert.equal(spreadReadingSchema.safeParse({ answer: "Этот вывод ещё не проверен.", cards: ["Слишком короткий расклад."], synthesis: "Не хватает двух карт." }).success, false);
  const cards = resolveLabCards("move")!;
  const reading = spreadReadingSchema.parse({
    answer: "Выбирай следующее действие, не руби с плеча.",
    cards: ["Первая карта говорит о смене курса.", "Вторая уточняет, что потребуется план.", "Третья указывает на практический результат."],
    synthesis: "Вместе карты предлагают пробовать новое постепенно.",
  });
  const album = buildTelegramAlbum(cards, "https://oracle.example");
  const reply = formatTelegramSpread(reading, cards);
  assert.equal(album.length, 3);
  assert.deepEqual(album.map(x => new URL(x.media).pathname), cards.map(c => c.imageUrl));
  assert.deepEqual(album.map(x => x.caption.slice(3)), cards.map(c => c.name.ru));
  let last = 0;
  for (const card of cards) {
    const found = reply.indexOf(card.name.ru);
    assert.ok(found > last);
    last = found;
  }
  assert.ok(reply.endsWith(reading.synthesis));
  assert.ok(reply.length < 4096);
});

test("lab fails closed and only admits the configured email", () => {
  assert.equal(isSpreadLabOwner("owner@example.com", ""), false);
  assert.equal(isSpreadLabOwner(null, "owner@example.com"), false);
  assert.equal(isSpreadLabOwner("other@example.com", "owner@example.com"), false);
  assert.equal(isSpreadLabOwner("OWNER@example.com", " owner@example.com "), true);
});

test("Telegram only accepts the configured secret and private allowlisted chats", () => {
  assert.equal(matchesTelegramSecret("secret", "secret"), true);
  assert.equal(matchesTelegramSecret("sacret", "secret"), false);
  assert.equal(matchesTelegramSecret(null, "secret"), false);
  const base = { update_id: 7, message: { chat: { id: 21, type: "private" }, text: "Что делать?" } };
  assert.deepEqual(getTelegramQuestion(base, "20, 21"), { updateId: 7, chatId: 21, text: "Что делать?" });
  assert.equal(getTelegramQuestion(base, "20"), null);
  assert.equal(getTelegramQuestion({ ...base, message: { ...base.message, chat: { id: 21, type: "group" } } }, "21"), null);
  assert.equal(getTelegramQuestion(base, undefined), null);
});

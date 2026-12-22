import assert from "node:assert/strict";
import test from "node:test";
import { buildAskReadingPlan } from "./ask-reading-plan";
import { buildAskSpreadInput } from "./spread-reading";
import { allTarotCards, getCardById } from "./tarot-cards";

const cases = [
  ["Стоит ли мне менять стрижку на этой неделе?", [
    ["minor-wands-11", "major-1", "major-19", "directional"],
    ["minor-swords-9", "major-18", "minor-swords-4", "cautious"],
    ["minor-swords-5", "major-13", "major-19", "conditional"],
  ]],
  ["Стоит ли мне уже сейчас искать новую работу?", [
    ["minor-cups-8", "major-7", "minor-pentacles-1", "directional"],
    ["minor-swords-2", "major-18", "minor-pentacles-4", "cautious"],
    ["minor-cups-7", "major-11", "minor-pentacles-3", "conditional"],
  ]],
  ["Стоит ли мне первым написать другу после ссоры?", [
    ["minor-cups-5", "minor-cups-6", "minor-cups-2", "directional"],
    ["minor-swords-5", "minor-swords-12", "minor-swords-4", "cautious"],
    ["minor-swords-2", "minor-swords-13", "major-14", "measured"],
  ]],
  ["Как мне провести эту субботу, чтобы перезагрузиться?", [
    ["minor-cups-3", "minor-wands-11", "major-19", "directional"],
    ["minor-wands-10", "major-9", "minor-swords-4", "cautious"],
    ["minor-pentacles-2", "major-14", "minor-swords-6", "directional"],
  ]],
  ["Что меня ждёт в новом году?", [
    ["major-0", "major-1", "minor-pentacles-1", "directional"],
    ["minor-wands-10", "major-9", "minor-swords-4", "cautious"],
    ["minor-pentacles-2", "major-11", "minor-swords-6", "directional"],
  ]],
] as const;

for (const [question, variants] of cases) {
  test(question, () => {
    const signatures = variants.map(([a, b, c, mode]) => {
      const cards = [a, b, c].map(id => getCardById(id)!);
      const plan = buildAskReadingPlan(cards);
      assert.equal(plan.mode, mode);
      assert.equal(plan.pivot.card, cards[1].name.ru);
      assert.equal(plan.conclusion.card, cards[2].name.ru);
      assert.deepEqual(JSON.parse(buildAskSpreadInput(question, cards)).readingPlan, plan);
      return [plan.mode, plan.direction, plan.condition?.pointsTo].join("/");
    });
    assert.equal(new Set(signatures).size, 3, "not merely different card names");
  });
}

test("all 78 cards have a direction in each position", () => {
  assert.equal(allTarotCards.length, 78);
  for (const card of allTarotCards) {
    const [a, b] = allTarotCards.filter(c => c.id !== card.id);
    for (const cards of [[card, a, b], [a, card, b], [a, b, card]]) {
      const plan = buildAskReadingPlan(cards);
      assert.ok(plan.direction && plan.context.pointsTo && plan.pivot.pointsTo);
    }
  }
});

test("one pivot can turn the same opening and ending into a conditional answer", () => {
  const [present, positive, cautious, outcome] = [
    "minor-cups-5", "minor-cups-6", "major-18", "minor-cups-2",
  ].map(id => getCardById(id)!);
  const a = buildAskReadingPlan([present, positive, outcome]);
  const b = buildAskReadingPlan([present, cautious, outcome]);
  assert.equal(a.direction, b.direction);
  assert.equal(a.mode, "directional");
  assert.equal(b.mode, "conditional");
  assert.equal(b.condition?.card, cautious.name.ru);
  assert.notEqual(a.direction, buildAskReadingPlan([outcome, cautious, present]).direction);
});

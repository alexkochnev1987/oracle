import assert from "node:assert/strict";
import test from "node:test";
import { buildNewYearReadingPlan } from "./new-year-reading-plan";
import { buildReadingPrompt } from "./reading-prompt-builder";
import { getCardById } from "./tarot-cards";

const question = "Что меня ждёт в новом году?";
const spreads = [
  ["major-0", "major-1", "minor-pentacles-1"],
  ["minor-wands-10", "major-9", "minor-swords-4"],
  ["minor-pentacles-2", "major-11", "minor-swords-6"],
].map(ids => ids.map(id => getCardById(id)!));

test("the same New Year question receives three distinct directions before the model", async () => {
  const plans = spreads.map(cards => buildNewYearReadingPlan(cards, "ru")!);
  assert.match(plans[0].themeOfYear, /promising idea/);
  assert.match(plans[1].themeOfYear, /recovery/);
  assert.match(plans[2].themeOfYear, /different chapter/);
  for (const [i, selectedCards] of spreads.entries()) {
    const prompt = await buildReadingPrompt({ question, locale: "ru", selectedCards });
    assert.ok(prompt.includes(JSON.stringify(plans[i])));
    assert.ok(prompt.includes("<!-- oracle:details -->"));
    assert.doesNotMatch(prompt, /Before drafting, pick the card/);
    const withContext = await buildReadingPrompt({
      question, locale: "ru", selectedCards,
      birthDate: "12 July", imageAnalysisResult: "A person by a window.",
    });
    assert.ok(withContext.includes(JSON.stringify(plans[i])));
  }
});

test("plan keeps names localized without changing the annual theme", () => {
  const ru = buildNewYearReadingPlan(spreads[0], "ru")!;
  const en = buildNewYearReadingPlan(spreads[0], "en")!;
  assert.equal(ru.themeOfYear, en.themeOfYear);
  assert.equal(en.startingThread.card, "The Fool");
  assert.notEqual(ru.startingThread.card, en.startingThread.card);
});

test("legacy and incomplete draws keep the existing interpretation flow", async () => {
  for (const cardSet of [[], [spreads[0][0]], Array(3).fill(spreads[0][0])]) {
    const prompt = await buildReadingPrompt({ question, locale: "ru", selectedCards: cardSet });
    assert.match(prompt, /Before drafting, pick the card/);
    assert.doesNotMatch(prompt, /themeOfYear/);
  }
});

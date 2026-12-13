import assert from "node:assert/strict";
import test from "node:test";
import { splitReadingAnswer } from "./reading-answer";
import { buildReadingPrompt } from "./reading-prompt-builder";

test("separates the answer and cards without changing saved Markdown", () => {
  const text = "Кот. Будильник снят с дежурства.\r\n\r\n<!-- oracle:details -->\r\n\r\n**Семёрка Мечей**";
  assert.deepEqual(splitReadingAnswer(text), {
    answer: "Кот. Будильник снят с дежурства.",
    details: "**Семёрка Мечей**",
  });
});

test("supports a streamed answer whose details have not arrived yet", () => {
  assert.deepEqual(splitReadingAnswer("Кот.\n\n<!-- oracle:details -->"), {
    answer: "Кот.",
    details: "",
  });
});

test("shows old readings and an unfinished delimiter unchanged", () => {
  for (const text of ["### Personal Mantra\n\n**Legacy**", "Кот.\n\n<!-- oracle:det"]) {
    assert.deepEqual(splitReadingAnswer(text), { answer: "", details: text });
  }
});

test("rendered prompt leads with the answer and omits unavailable context", async () => {
  const prompt = await buildReadingPrompt({
    question: "Кто победит: кот или будильник?",
    selectedCardsNames: "Семёрка Мечей",
    locale: "ru",
  });
  assert.match(prompt, /Кто победит: кот или будильник/);
  assert.match(prompt, /Семёрка Мечей/);
  assert.match(prompt, /Write in Russian/);
  assert.match(prompt, /Begin with the direct answer/);
  assert.match(prompt, /<!-- oracle:details -->/);
  assert.doesNotMatch(prompt, /{{|Optional birth date:|Optional description of the photo:/);
});

test("keeps dollar signs and template-like text in the question literal", async () => {
  const question = 'Мой бюджет $&. Что означает {{responseLanguage}}?';
  const prompt = await buildReadingPrompt({ question, locale: "ru" });
  assert.ok(prompt.includes(question));
});

test("email keeps both sections without exposing the internal delimiter", async () => {
  const { generateEmailHTML, generateEmailText } = await import("./email-template");
  const reading = {
    question: "Кот или будильник?",
    predictionText: "Кот.\n\n<!-- oracle:details -->\n\nОн уже проснулся.",
    tarotReaderId: "alien-seer",
    createdAt: new Date("2026-12-13T00:00:00Z"),
  };
  for (const body of [generateEmailHTML(reading), generateEmailText(reading)]) {
    assert.match(body, /Кот\./);
    assert.match(body, /Он уже проснулся\./);
    assert.doesNotMatch(body, /oracle:details/);
  }
});

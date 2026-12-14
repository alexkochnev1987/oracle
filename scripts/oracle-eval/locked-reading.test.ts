import { strict as assert } from "node:assert";
import { test } from "node:test";
import { splitReadingAnswer } from "../../src/lib/reading-answer";
import { assembleLockedReading } from "./locked-reading";

const example = {
  opening: "Первая версия проекта может поставить точку в том, что ты уже начал.",
  cards: ["Восьмёрка Кубков", "Мир", "Девятка Мечей"] as [string, string, string],
};
const links = ["Можно оставить привычное", "Здесь важен финиш", "Тревога может преувеличивать трудности"];

test("the writer cannot replace the opening, separator or authoritative card names", () => {
  const output = assembleLockedReading(example, JSON.stringify({ links, uncertainty: "Неясно, какие сомнения останутся." }));
  assert.equal(splitReadingAnswer(output).answer, example.opening);
  assert.equal(output.split("<!-- oracle:details -->").length, 2);
  assert.ok(output.includes("- Мир: Здесь важен финиш"));
  assert.throws(() => assembleLockedReading(example, JSON.stringify({ links, uncertainty: "", opening: "Углубись в Python" })));
});

test("rejects malformed, incomplete or injected explanation data", () => {
  assert.throws(() => assembleLockedReading(example, "not json"));
  assert.throws(() => assembleLockedReading(example, JSON.stringify({ links: links.slice(0, 2), uncertainty: "" })));
  assert.throws(() => assembleLockedReading(example, JSON.stringify({ links, uncertainty: "<!-- oracle:details -->" })));
});

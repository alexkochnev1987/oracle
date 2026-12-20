import assert from "node:assert/strict";
import test from "node:test";

import { resolvePossibility } from "./select-possibility";

const candidates = {
  A: "Чужая партия может подсказать тебе, где твой фрагмент лучше звучит вместе со всеми.",
  B: "Вдохновение гарантировано.",
};

test("a choice returns the exact selected text, in either position", () => {
  assert.equal(resolvePossibility(candidates, " A\n"), candidates.A);
  assert.equal(resolvePossibility({ A: candidates.B, B: candidates.A }, "B"), candidates.A);
});

test("rejection never inserts a fallback", () => {
  assert.equal(resolvePossibility(candidates, "NONE"), null);
});

test("a rewrite, explanation, or empty selection fails instead of reaching the reading", () => {
  for (const raw of ["", "A because…", "Чужая партия подскажет…", '"B"']) {
    assert.throws(() => resolvePossibility(candidates, raw), /Expected A, B, or NONE/);
  }
  assert.throws(() => resolvePossibility({ A: " ", B: "OK" }, "A"), /empty/);
});

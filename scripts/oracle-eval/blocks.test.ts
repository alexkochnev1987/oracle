import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { blockNames, withBlocks } from "./blocks";
import { cases } from "./cases";
import { getCardById } from "../../src/lib/tarot-cards";

const baseline = readFileSync("public/agents/oracle-reading.md", "utf8");

test("baseline is not modified and every block is replaceable independently", () => {
  assert.equal(withBlocks(baseline, {}), baseline);
  for (const name of blockNames) {
    const marker = `[EXPERIMENT ${name}]`;
    const result = withBlocks(baseline, { [name]: marker });
    const removed = baseline.split("\n").filter(line => !result.split("\n").includes(line));
    assert.equal(removed.length, 1);
    assert.equal(result.replace(marker, removed[0]), baseline);
    assert.throws(() => withBlocks("", { [name]: marker }));
    assert.throws(() => withBlocks(baseline + "\n" + baseline, { [name]: marker }));
  }
});

test("six development cases, four held-out cases and two alternate spreads use valid distinct cards", () => {
  assert.equal(new Set(cases.map(test => test.id)).size, 10);
  assert.equal(cases.filter(test => test.split === "dev").length, 6);
  assert.equal(cases.filter(test => test.split === "holdout").length, 4);
  assert.equal(cases.filter(test => test.contrast).length, 2);
  for (const entry of cases) {
    for (const spread of [entry.cards, ...(entry.contrast ? [entry.contrast] : [])]) {
      assert.equal(new Set(spread).size, 3);
      assert.ok(spread.every(getCardById));
    }
  }
});

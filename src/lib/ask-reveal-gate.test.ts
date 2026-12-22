import assert from "node:assert/strict";
import test from "node:test";
import { readAfterAskReveal } from "./ask-reveal-gate";

test("a complete reply cannot be shown until the last card opens", async () => {
  const reveal = Promise.withResolvers<void>();
  const visible: string[] = [];
  let started = false;
  let completed = false;
  const reading = readAfterAskReveal(async (emit) => {
    started = true;
    emit("Скорее ");
    emit("да.");
    return "done";
  }, () => reveal.promise, (text) => visible.push(text), new AbortController().signal)
    .then((result) => { completed = true; return result; });
  await Promise.resolve();
  assert.ok(started);
  assert.deepEqual(visible, []);
  assert.equal(completed, false);
  reveal.resolve();
  assert.equal(await reading, "done");
  assert.deepEqual(visible, ["Скорее да."]);
});

test("deltas arriving after the reveal stream without waiting for completion", async () => {
  const reveal = Promise.withResolvers<void>();
  const finish = Promise.withResolvers<string>();
  const visible: string[] = [];
  let emit!: (text: string) => void;
  const reading = readAfterAskReveal((onDelta) => {
    emit = onDelta;
    return finish.promise;
  }, () => reveal.promise, (text) => visible.push(text), new AbortController().signal);
  reveal.resolve();
  await Promise.resolve();
  emit("Жди");
  assert.deepEqual(visible, ["Жди"]);
  finish.resolve("done");
  await reading;
});

test("early provider failures stay handled and surface after the reveal", async () => {
  const reveal = Promise.withResolvers<void>();
  const failure = new Error("offline");
  const reading = readAfterAskReveal(async () => { throw failure; },
    () => reveal.promise, () => assert.fail("unexpected text"), new AbortController().signal);
  const check = assert.rejects(reading, failure);
  await Promise.resolve();
  reveal.resolve();
  await check;
});

test("an aborted animation never flushes the buffered answer", async () => {
  const controller = new AbortController();
  const reveal = Promise.withResolvers<void>();
  const reading = readAfterAskReveal(async (emit) => {
    emit("Скорее да.");
    return "done";
  }, () => reveal.promise, () => assert.fail("unexpected text"), controller.signal);
  controller.abort();
  reveal.resolve();
  await assert.rejects(reading, { name: "AbortError" });
});

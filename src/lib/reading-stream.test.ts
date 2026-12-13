import assert from "node:assert/strict";
import test from "node:test";
import { readReadingStream, type ReadingEvent } from "./reading-stream";

function events(messages: ReadingEvent[]) {
  const bytes = new TextEncoder().encode(messages.map((event) => JSON.stringify(event) + "\n").join(""));
  return new ReadableStream<Uint8Array>({
    start(controller) {
      // Split even within multibyte Cyrillic characters and event frames.
      for (const byte of bytes) controller.enqueue(new Uint8Array([byte]));
      controller.close();
    },
  });
}

test("decodes split streaming text and trusts the committed result and balance", async () => {
  const deltas: string[] = [];
  const completed = { type: "complete", text: "Сохранённый расклад", credits: 0 } as const;
  const result = await readReadingStream(
    events([{ type: "delta", text: "Карты открыты" }, completed]),
    (delta) => deltas.push(delta),
  );
  assert.deepEqual(deltas, ["Карты открыты"]);
  assert.deepEqual(result, completed);
});

test("a provider failure after partial output is not treated as a finished reading", async () => {
  const failed = { type: "error", code: "generation_failed" } as const;
  assert.deepEqual(
    await readReadingStream(events([{ type: "delta", text: "Partial" }, failed]), () => {}),
    failed,
  );
});

test("a dropped connection without a completion event is not success", async () => {
  await assert.rejects(
    readReadingStream(events([{ type: "delta", text: "Partial" }]), () => {}),
    /Missing final generation event/,
  );
});

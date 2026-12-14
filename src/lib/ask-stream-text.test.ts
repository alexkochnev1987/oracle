import assert from "node:assert/strict";
import test from "node:test";
import { readPartialAskAnswer } from "./ask-stream-text";
import { readReadingStream } from "./reading-stream";

test("the first readable answer arrives before the JSON field is complete", () => {
  assert.equal(readPartialAskAnswer('{"ans'), "");
  assert.equal(readPartialAskAnswer('{"answer":"Первый'), "Первый");
  assert.equal(readPartialAskAnswer('{"answer":"Первый шаг","cards":["не показывать'), "Первый шаг");
  assert.equal(readPartialAskAnswer('{"cards":["не показывать"],"answer":"текст'), "");
});

test("incomplete escapes and UTF-16 pairs never reach the display", () => {
  const beginning = '{"answer":"Шаг ';
  assert.equal(readPartialAskAnswer(beginning + '\\u041'), "Шаг ");
  assert.equal(readPartialAskAnswer(beginning + '\\u0410'), "Шаг А");
  assert.equal(readPartialAskAnswer(beginning + '\\ud83d'), "Шаг ");
  assert.equal(readPartialAskAnswer(beginning + '\\ud83d\\ude80'), "Шаг 🚀");
  assert.equal(readPartialAskAnswer(beginning + '\\"да'), 'Шаг "да');
});

test("the UI receives a delta before the committed result", async () => {
  const encoder = new TextEncoder();
  const stream = new TransformStream<Uint8Array>();
  const writer = stream.writable.getWriter();
  let deliver!: (text: string) => void;
  const firstText = new Promise<string>((resolve) => { deliver = resolve; });
  const resultPromise = readReadingStream(stream.readable, deliver);
  await writer.write(encoder.encode('{"type":"delta","text":"Первый шаг"}\n'));
  assert.equal(await firstText, "Первый шаг");
  await writer.write(encoder.encode('{"type":"complete","id":"ask_saved","text":"Первый шаг.","credits":7}\n'));
  assert.deepEqual(await resultPromise, { type: "complete", id: "ask_saved", text: "Первый шаг.", credits: 7 });
});

import assert from "node:assert/strict";
import test from "node:test";
import { readPartialAskAnswer } from "./ask-stream-text";
import { readReadingStream } from "./reading-stream";
import { spreadReadingSchema } from "./spread-reading";

const groundwork = JSON.stringify({
  cards: ['Первый [символ]: "цитата"', "Второй символ", "Третий символ"],
  synthesis: 'Связь "answer": не часть ответа',
}).slice(0, -1);

test("only the answer streams, after the three interpretations and synthesis", () => {
  assert.equal(readPartialAskAnswer('{"answer":"Общий совет'), "");
  assert.equal(readPartialAskAnswer('{"cards":["одна"],"synthesis":"Связь","answer":"текст'), "");
  assert.equal(readPartialAskAnswer(groundwork), "");
  assert.equal(readPartialAskAnswer(groundwork + ',"ans'), "");
  assert.equal(readPartialAskAnswer(groundwork + ',"answer":"Первый'), "Первый");
  assert.equal(readPartialAskAnswer(groundwork + ',"answer":"Первый шаг"}'), "Первый шаг");
});

test("incomplete escapes and UTF-16 pairs never reach the display", () => {
  const beginning = groundwork + ',"answer":"Шаг ';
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

test("a valid answer-first model response can complete without a preview", async () => {
  const reading = {
    answer: "Сначала уточни, какие условия для тебя важны.",
    cards: ["В этой ситуации выбор пока не ясен.", "Луна добавляет неопределённость.", "Последняя карта указывает на стабильность."],
    synthesis: "Сравни условия, прежде чем отказываться от текущей работы.",
  };
  const raw = JSON.stringify(reading);
  assert.equal(readPartialAskAnswer(raw), "");
  assert.deepEqual(spreadReadingSchema.parse(JSON.parse(raw)), reading);
  const event = { type: "complete", id: "ask_saved", text: reading.answer, credits: 7 };
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(JSON.stringify(event) + "\n"));
      controller.close();
    },
  });
  assert.deepEqual(await readReadingStream(body, () => assert.fail("Unexpected preview delta")), event);
});

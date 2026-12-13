import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import test from "node:test";
import { createTarotReading, createTarotReadingStream } from "./openai";
import { getCardById } from "./tarot-cards";

test("streaming and non-streaming generation send the same grounded card context", async () => {
  const prompts: string[] = [];
  const server = createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw);
    prompts.push(body.messages[1].content[0].text);
    if (body.stream) {
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      res.end('data: {"choices":[{"delta":{"content":"Test answer"},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n');
    } else {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end('{"choices":[{"message":{"content":"Test answer"}}]}');
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const apiKey = process.env.OPENAI_API_KEY;
  const baseURL = process.env.OPENAI_BASE_URL;
  process.env.OPENAI_API_KEY = "test-only";
  process.env.OPENAI_BASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`;
  try {
    const input = {
      question: "Что делать с проектом?",
      tarotReaderId: "mechanical-prophet",
      locale: "ru",
      selectedCards: [getCardById("major-0")!, getCardById("minor-pentacles-8")!],
    } as const;
    assert.equal(await createTarotReading(input), "Test answer");
    let streamed = "";
    for await (const chunk of createTarotReadingStream(input, new AbortController().signal)) streamed += chunk;
    assert.equal(streamed, "Test answer");
    assert.equal(prompts.length, 2);
    assert.equal(prompts[0], prompts[1]);
    assert.match(prompts[0], /1\. Шут \| Traditional theme:/);
    assert.match(prompts[0], /2\. Восьмерка Пентаклей \| Traditional theme:/);
  } finally {
    if (apiKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = apiKey;
    if (baseURL === undefined) delete process.env.OPENAI_BASE_URL;
    else process.env.OPENAI_BASE_URL = baseURL;
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

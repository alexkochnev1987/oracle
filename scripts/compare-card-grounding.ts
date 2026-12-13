import { readFile } from "node:fs/promises";
import OpenAI from "openai";
import { getTarotReader } from "../src/lib/get-tarot-reader";
import { renderPrompt } from "../src/lib/oracle-prompt-loader";
import { buildReadingPrompt } from "../src/lib/reading-prompt-builder";
import { formatCardsForPrompt, getCardById } from "../src/lib/tarot-cards";

const question = "В январе углубиться в Python или выпустить первую версию своего проекта?";
const spreads = {
  A: ["major-0", "minor-pentacles-8", "major-21"],
  B: ["major-9", "major-12", "major-14"],
};

async function main() {
  const baselinePath = process.argv[2];
  const dryRun = process.argv.includes("--dry-run");
  if (!baselinePath) throw new Error("Pass the baseline template path as the first argument.");
  const baseline = await readFile(baselinePath, "utf8");
  const system = await getTarotReader("mechanical-prophet", "ru");
  const cases = [];
  for (const [spread, ids] of Object.entries(spreads)) {
    const cards = ids.map((id) => {
      const card = getCardById(id);
      if (!card) throw new Error(`Unknown card: ${id}`);
      return card;
    });
    cases.push({
      spread, version: "baseline",
      prompt: renderPrompt(baseline, {
        question, responseLanguage: "Russian", selectedCards: formatCardsForPrompt(cards, "ru"),
      }),
    }, {
      spread, version: "candidate",
      prompt: await buildReadingPrompt({ question, locale: "ru", selectedCards: cards }),
    });
  }
  if (dryRun) {
    console.log(JSON.stringify(cases, null, 2));
    return;
  }
  if (!process.env.OPENAI_API_KEY) throw new Error("Set OPENAI_API_KEY in an isolated test environment.");
  const client = new OpenAI();
  for (let run = 1; run <= 3; run++) {
    for (const { spread, version, prompt } of cases) {
      const stream = await client.chat.completions.create({
        model: "gpt-4o-mini", temperature: 0.8, max_tokens: 1000, stream: true,
        messages: [{ role: "system", content: system }, { role: "user", content: prompt }],
      });
      let answer = "";
      let finishReason = null;
      for await (const chunk of stream) {
        answer += chunk.choices[0]?.delta.content ?? "";
        finishReason = chunk.choices[0]?.finish_reason ?? finishReason;
      }
      console.log(JSON.stringify({ run, spread, version, finishReason, answer }));
    }
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : "Comparison failed.");
  process.exitCode = 1;
});

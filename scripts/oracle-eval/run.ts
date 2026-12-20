import { readFile } from "node:fs/promises";
import { createHash, randomInt } from "node:crypto";
import { parseArgs } from "node:util";
import OpenAI from "openai";
import { getTarotReader } from "../../src/lib/get-tarot-reader";
import { renderPrompt } from "../../src/lib/oracle-prompt-loader";
import { formatCardContextForPrompt, getCardById } from "../../src/lib/tarot-cards";
import { blockNames, experimentalBlocks, withBlocks, type BlockName } from "./blocks";
import { cases } from "./cases";

async function main() {
  const { values } = parseArgs({ options: {
    split: { type: "string", default: "dev" },
    blocks: { type: "string", multiple: true },
    compare: { type: "string", multiple: true },
    baseline: { type: "string", default: "public/agents/oracle-reading.md" },
    live: { type: "boolean", default: false },
  } });
  if (!["dev", "holdout"].includes(values.split)) throw new Error("Use --split dev|holdout");
  const baseline = await readFile(values.baseline, "utf8");
  const pick = (names: string[]) => Object.fromEntries(names.map(name => {
    if (!blockNames.includes(name as BlockName)) throw new Error("Unknown block");
    return [name, experimentalBlocks[name as BlockName]];
  }));
  const baseNames = values.blocks ?? [];
  const otherNames = values.compare ?? ["grounding"];
  const templates = [withBlocks(baseline, pick(baseNames)), withBlocks(baseline, pick(otherNames))];
  if (templates[0] === templates[1]) throw new Error("Compared versions must differ");
  const key = process.env.ORACLE_EVAL_OPENAI_API_KEY;
  if (values.live && !key) throw new Error("Live mode requires a separate ORACLE_EVAL_OPENAI_API_KEY");
  const client = values.live ? new OpenAI({ apiKey: key, maxRetries: 0, timeout: 30000 }) : null;

  for (const test of cases.filter(test => test.split === values.split)) {
    const system = await getTarotReader(test.voice, "ru");
    for (const [spread, ids] of [["original", test.cards], ...(test.contrast ? [["contrast", test.contrast]] : [])] as [string, readonly string[]][]) {
      const cards = ids.map(id => {
        const card = getCardById(id);
        if (!card) throw new Error(`Unknown card: ${id}`);
        return card;
      });
      const order = randomInt(2) ? [0, 1] : [1, 0];
      const result = [];
      for (const [label, i] of order.entries()) {
        const user = renderPrompt(templates[i], { question: test.question, selectedCards: formatCardContextForPrompt(cards, "ru"), responseLanguage: "Russian" });
        const settings = { model: "gpt-4o-mini", temperature: 0.8, max_tokens: 1000 };
        const messages = [{ role: "system" as const, content: system }, { role: "user" as const, content: user }];
        const request = { ...settings, messages };
        const response = client ? await client.chat.completions.create({ ...request, store: false }) : null;
        const answer = response?.choices[0];
        result.push({ label: label ? "B" : "A", ...(client ? {
          answer: answer?.message.content,
          finish: answer?.finish_reason,
          usage: response?.usage,
        } : { request }) });
      }
      console.log(JSON.stringify({ id: test.id, spread, question: test.question, cards: cards.map(c => c.name.ru), result }));
      console.error(JSON.stringify({ id: test.id, spread, A: order[0] ? otherNames : baseNames, B: order[1] ? otherNames : baseNames, baseline: createHash("sha256").update(baseline).digest("hex") }));
    }
  }
}

main().catch(error => {
  // Avoid logging provider error payloads, prompts, or credentials.
  console.error(error instanceof OpenAI.APIError ? `Model request failed: HTTP ${error.status ?? "unknown"}` : error instanceof Error ? error.message : "Evaluation failed.");
  process.exitCode = 1;
});

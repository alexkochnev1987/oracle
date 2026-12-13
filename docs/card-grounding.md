# Card-grounded Oracle readings

The result leads with one clear recommendation. The expandable interpretation introduces each card to a beginner, then connects the spread to a choice, timing, limit, or action. For an either/or question, state the order when both actions make sense. A reading should not sound like three dictionary entries or change its verdict midway.

The 78 short themes in `src/lib/tarot-card-context.ts` are editorial interpretations in the Rider–Waite–Smith tradition. Reference examples: [Biddy Tarot's combinations](https://biddytarot.com/blog/tarot-card-combinations/) and Labyrinthos on [the Fool](https://labyrinthos.co/blogs/learn-tarot-with-labyrinthos-academy/the-fool-tarot-card-spread), [Eight of Pentacles](https://labyrinthos.co/blogs/tarot-card-meanings-list/eight-of-pentacles-meaning-tarot-card-meanings) and [the World](https://labyrinthos.co/blogs/learn-tarot-with-labyrinthos-academy/the-world-tarot-card-spread). Artwork notes are separate and only included for images visually checked against `public/tarot`. Do not fill missing notes with details from another deck.

## Verification

Run `node --import tsx --test src/lib/*.test.ts`. The mock-provider test checks the actual SDK payload in both generation modes without writing any readings or using model credits. It does not evaluate writing quality.

Before release, run the base and candidate prompts three times on each of the two spreads below, with the same model, temperature, language and Mechanical Prophet voice. Call the model directly from an isolated test environment; do not use the random, database-writing `test:ai` runner. Compare the complete responses blind.

- Question: «В январе углубиться в Python или выпустить первую версию своего проекта?»
- A: `major-0, minor-pentacles-8, major-21`
- B: `major-9, major-12, major-14`

Run from the repository root using a pre-change template and a test key supplied by the environment:
```sh
git show 9ddac4b:public/agents/oracle-reading.md > /tmp/oracle-baseline.md
node --import tsx scripts/compare-card-grounding.ts /tmp/oracle-baseline.md --dry-run
node --import tsx scripts/compare-card-grounding.ts /tmp/oracle-baseline.md > /tmp/oracle-comparison.jsonl
```
The second command assembles prompts without reaching the provider. The third makes 12 model calls and consumes API tokens, but doesn't touch the production app or database.

Pass criteria: a beginner understands what each drawn card symbolizes; no undrawn cards or unverified artwork details; the spread supports the opening advice without repeating or contradicting it; changing the spread changes a practical choice, reason, limit or next step. Opposite verdicts are not required. Check at least one open-ended question with another Oracle before release.

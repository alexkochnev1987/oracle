# Oracle: direction vs presentation diagnosis

**Status: not for production.** Playground, gpt-4o-mini, temperature 0.3,
600 max output tokens. Six development inputs: two contrasting spreads each
for rehearsal/drawing and Python/release, plus a disagreement and a joke.
Six batches × six calls = 36 completed generations. No blind holdouts used.
Counts below are manual editorial checks, not statistical guarantees.

| Batch | What changed | Finding |
|---|---|---|
| Planner, short plain text | Direction / lead / possibility / unknown | The quiet drawing spread still picked rehearsal, and the World spread picked Python. Both contrast pairs collapsed. |
| Writer, fixed editorial direction | Full spread plus preselected meaning | The directions mostly survived, but the writer changed leading cards (Three of Cups to Seven of Wands; Hanged Man to Hermit) and added “вдохновение … точно будет”. |
| Writer, tighter input | Question plus fixed editorial direction, no full spread | It still added boilerplate and unsupported details, including an irrelevant bicycle proverb in the Python reading. |
| Planner, explicit competing evidence | Compare both options in pipe-separated fields | Only the rehearsal pair clearly separated. Several fields were echoed as labels or left unclear, including the second Python plan. |
| Planner, explicit JSON fields | decision / lead / evidence / possibility / unknown | Both contrasting pairs separated clearly. The friend plan dropped the stated disagreement, and the joke became literal. This was plain-text Playground JSON, not backend-enforced Structured Outputs. |
| End-to-end writer on the last plans | Reuse generated plans, without giving the full spread again | The four either/or directions survived, but the writer added unsupported flourishes (a hall, a “masterpiece” becoming a hit) and could not recover the missed disagreement or humor. |

## Representative evidence

- Same rehearsal question: the structured planner selected rehearsal with
  Three of Cups, then drawing with World. Its rationale named joint effort
  versus bringing a piece to completion. The writer kept these choices
  but added “может, ваши идеи взорвут зал?” and “может, ваш шедевр станет
  настоящим хитом?” Neither was in the plans.
- Same Python question: World → release; Hermit → study. Example raw opening:
  “Углубление в Python может привести к значительному улучшению навыков и
  подготовке к успешному выпуску проекта.” Correct choice, still generic.
- Friend: the planner selected “использовать доступные слова”, losing
  “я всё ещё не согласен”. The final author gave generic advice about
  communication. This is a planner omission, not something a style rewrite
  should be expected to repair.
- Alarm: the planner chose a cat but framed it as a soft wake-up. The writer
  preserved the bland premise. The joke was already missing in the plan.

## Exact next changes, by owner

1. **Planner**: preserve the question type and explicit constraints as
   separate fields (especially disagreement and playful intent); give each
   one a regression check. Keep one selected direction, a lead card ID,
   concrete possible change, and an uncertainty. Validate that the lead
   ID belongs to the actual spread. Do not equate parseable JSON with good
   card grounding.
2. **Author**: keep the direction and uncertainty read-only; give it only
   the chosen card evidence, not a second opportunity to select the lead.
   Evaluate fidelity using fixed good plans. Reject unsupported circumstances,
   added promises, and clever-sounding but irrelevant metaphors. If the
   author remains unreliable, compare a different writer model on these
   fixed plans rather than continuing to rewrite the planner.
3. **Application**: supply authoritative card names, order, and formatting.
   Do not route customer traffic through the prototype until the generation
   quality passes a fresh blind evaluation. No production prompt in this PR
   was changed.

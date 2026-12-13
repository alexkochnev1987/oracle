# Oracle prompt experiments

The live prompt, reader voices, model, and parsing are unchanged. This draft adds experiment tools, not a feature release.

## Workflow

1. Freeze the current production template (or pass a preserved copy using `--baseline`). Keep the model, settings, question, voice, localized card context and card order the same within each pair.
2. Change one block per iteration: `grounding` (which possibility the spread suggests), `opening` (the prediction itself), or `details` (why these cards suggest it). Keep accepted blocks in both arms of the next experiment; an unchanged arm is not a new experiment.
3. On six development questions, judge directness, hopeful possibility without promises, whether the cards materially change that possibility, and natural voice. Use alternate spreads for two choices: a verdict need not flip, but the reason, condition or imaginable outcome must change in a way that follows from the cards. Watch for fabricated personal context and an evasive or unfunny answer.
4. Only when a candidate is stable on development cases, use the four held-out questions and review randomized A/B with the key hidden. Require at least three wins, no fabricated personal facts or guarantees, and satisfactory results on both card-swap questions. Repeat ambiguous samples; take failure as evidence, not an invitation to tune against held-out questions. Stop when the gate passes or after ten iterations. If it does not pass, leave the production prompt alone.

## Commands

From the repository root, render inputs without calling a model:

```sh
node --import tsx scripts/oracle-eval/run.ts --split dev \
  --blocks grounding --compare grounding --compare opening \
  > /tmp/oracle-pairs.jsonl 2> /tmp/oracle-blind-key.jsonl
```

With a separate `ORACLE_EVAL_OPENAI_API_KEY` set securely, add `--live` for direct Chat Completions calls. Dev runs have 16 calls; holdout runs have 8. No retries, max 1000 output tokens per call; no production API key fallback, Oracle credits or user records. Only the live output is suitable for blind review: the dry-run includes both rendered prompts. Manually using the inputs in Playground also works, but uses the Playground endpoint rather than reproducing the deployed route end to end.

## Playground findings

Exploratory runs on development examples with gpt-4o-mini, temperature 0.8, max 1000, and no Oracle deployment. The first runs reused the earlier Playground fixtures; the scripted deck context is the source of truth for future scored runs. The committed experimental blocks are the best working direction so far, not an accepted release.

- Grounding alone: the original rehearsal spread and the alternate spread both still returned direct advice to finish the drawing. In the original spread the Three of Cups became a hypothetical celebration after the drawing, rather than a reason to consider the actual group activity.
- Opening revised separately to a possibility instead of an instruction: rehearsal spread shifted to an idea for the drawing coming from the rehearsal; the Hermit / Eight of Pentacles / World spread pointed to a quiet finish. Encouraging, but there was still generic phrasing.
- Tightening just the details in another variant did not reliably remove filler, and the playful example dodged the choice. This details variant was not kept.
- In the second contrast (Python vs first release), the candidate kept the same release recommendation with both spreads. It changed “closing an unfinished chapter” to “getting feedback and learning by doing,” but tried to read the Hanged Man as a reason not to pause. That rationale is not convincing enough; the second contrast has not passed. The stable comparison and four blind holdout runs are not yet completed.

### Representative complete pair: Python or first release, contrasting spread

Cards: Hermit / Hanged Man / Temperance; Mechanical Prophet. Punctuation as rendered in Playground, with the internal separator omitted.

**Current**

> Углубиться в Python. Это потребует времени на изучение, но улучшит навыки и повысит качество проекта. Первый шаг — выделить 30 минут в день для обучения.
>
> Отшельник символизирует необходимость уединения и самоанализа. Это указывает на то, что погружение в Python может помочь вам лучше понять свои цели и направления. Повешенный говорит о том, что пауза в действии позволит увидеть ситуацию с новой точки зрения, что также оправдывает временное сосредоточение на изучении. Умеренность подчеркивает важность сбалансированного подхода: можно одновременно осваивать Python и постепенно работать над проектом, но приоритет стоит отдать обучению для улучшения конечного продукта.

**Candidate**

> Выпуск первой версии проекта может стать ключевым шагом, открывающим новые возможности для обратной связи и улучшения. Углубление в Python может задержать этот процесс, а практика на реальном проекте может ускорить обучение.
>
> Первой картой является Отшельник, который указывает на необходимость самоанализа и понимания своих целей. Это может относиться к проекту, который требует внимания, но не обязательно означает, что нужно отодвигать его на второй план. Повешенный вносит элемент сомнения: сосредоточение на учебе может не принести желаемых результатов, если не будет применено на практике. Умеренность, представляющая баланс, подсказывает, что возможно найти пространство для обоих действий; однако выделение приоритета проекту может помочь избежать затягивания процесса.

For the next iteration, adjust only grounding: if a card suggests a pause, name what that pause would reveal for the actual choice rather than forcing it to justify the verdict. The opener, voices, output delimiter and safety wording stay unchanged.

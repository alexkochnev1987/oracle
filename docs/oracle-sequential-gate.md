# Sequential test: gate the planner before the writer

Playground, gpt-4o-mini, temperature 0.3. 20 completed generations:
three planner variants across six development inputs, then two author spot
checks using actual generated plans. No holdouts or production changes.

| Planner variant | Two card-swap pairs | Communication constraint | Humor and concrete scene |
| --- | --- | --- | --- |
| Explicit intent and constraint, verbatim echo | Rehearsal/drawing separated; release/study did not | Preserved disagreement in choice | Invented dialogue and fantasy scenes on serious requests |
| Explicit ban on invented dialogue/fantasy outside jokes | Neither pair separated | Choice preserved disagreement, scene predicted friend's reaction | Added team to project and generic unknown questions |
| Direct card-to-action mapping | Both pairs separated | Scene preserved disagreement; choice did not say it explicitly | Drafted group activities or advice instead of a plausible outcome |

Variant 3 chose rehearsal (Three of Cups) vs drawing (World) and release
(World) vs study (Hermit). It still proposed “Можно организовать вечерние
занятия по Python с друзьями” despite solitude/focus being the chosen
signal. Treat these directions as promising, not approved plans.

The two author spot checks isolated different failures:
- Drawing retained the chosen direction and the World, but changed
  a final-stroke possibility to a recommendation and glossary wording.
- Friend retained disagreement, but leaked the constraint's first-person
  wording and a meta label into the output (“Маг: Я всё ещё не согласен…”).
  Full pipeline not ready. Skip the held-out pass until the stage gates pass.

Next experiment: keep intent and constraints out of user-facing prose as
raw metadata; make the planner output a short, context-specific possible
event distinct from the chosen action. Audit that event against question
and card, not just against schema. Only then compare authors on identical
approved plans. Retain the single-call production path until a candidate
wins blind evaluation.

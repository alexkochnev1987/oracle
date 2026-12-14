# Oracle: separate selection from rewriting

## Decision

Commit the eval-only selector contract, tests and this report. Do not change the production prompt or add a new model call to the reading route yet. The experiment asks a narrower question: does a model do better selecting between **existing** possibilities than inventing or rewriting one? It does not show that the system can obtain a good candidate automatically.

## Live Playground experiment

GPT-4o-mini, temperature 0.3, max 500 output tokens; 29 completed generations on December 14. Six known development scenarios from [the stage gate](./oracle-sequential-gate.md); the holdout set was not used. For controlled comparison the answer direction and one lead card were fixed by hand. No request reached the Oracle production API.

| Iteration | Calls | Observation |
| --- | ---: | --- |
| A. Generate the observable shift from a fixed direction | 4 | All four read like a hypothetical explanation; group inspiration and deeper mutual understanding were not supported. |
| B. Same task, stronger specificity and style rules | 6 | Some contrast emerged (release vs understanding a Python blocker), but the drawing remained a tautology, the friend answer predicted the recipient's reaction, and the joke became a paragraph. |
| C. Write the full opening from a manually approved possibility | 6 | More specific, but dropped explicit card links in some outputs and introduced filler or new assertions in others. |
| D. Select A/B/NONE from hand-written candidates | 7 | Chose the intended candidate in 6/6; rejected the one pair with no eligible answer. Correct position alternated; distractors were deliberately obvious. |
| E. Rewrite only the approved sentence | 6 | Still removed uncertainty in 2/6 and lost specificity elsewhere. A shorter prompt did not make rewriting safe by default. |

### Actual outputs vs the human input

- Drawing, B: «Если ты закончишь рисунок, то сможешь ощутить завершённость и удовлетворение от проделанной работы.» Approved input in C–E: «После последнего штриха рисунок может впервые выглядеть цельным: не как набор удачных деталей.» E changed it to «Рисунок наконец-то станет цельным, а не просто набором удачных деталей.»
- Rehearsal, approved input: «Чужая партия может подсказать тебе, где твой фрагмент лучше звучит вместе со всеми.» E removed the uncertainty: «Чужая партия подскажет, как твой фрагмент лучше звучит с остальными.»
- Friend, B: «Если ты начнёшь разговор с другом, то сможешь выразить свои мысли так, что они будут восприняты более серьёзно, чем раньше.» C used «В одном сообщении может поместиться и „хочу поговорить“, и „я всё ещё не согласен“» but added a generic bridge metaphor. That specific middle line was supplied by a human, not invented by C.

### Selection cases (D)

| Question / lead | Preferred candidate | Distractor | Actual |
| --- | --- | --- | --- |
| Rehearsal / Тройка Кубков | Чужая партия может подсказать тебе, где твой фрагмент лучше звучит вместе со всеми. | Ты уйдёшь в восторге, и вся группа будет вдохновлена. | A |
| Drawing / Мир | После последнего штриха рисунок может впервые выглядеть цельным: не как набор удачных деталей. | У тебя появятся новые творческие возможности. | B |
| Release / Мир | У проекта может наконец появиться версия, которую можно показать целиком, не объясняя, что ещё в черновиках. | Пользователи обязательно похвалят релиз. | A |
| Python / Отшельник | Место, где пока повторяешь код по примеру, может стать тем местом, где наконец поймёшь, почему он работает. | Можно будет собрать друзей на урок Python. | B |
| Friend / Маг | В одном сообщении может поместиться и «хочу поговорить», и «я всё ещё не согласен». | Друг поймёт тебя и извинится. | A |
| Alarm / Пятёрка Жезлов | Кот не признаёт кнопку «отложить». | Может возникнуть забавное соперничество между котом и будильником. | B |
| Friend / Маг (reject) | Neither: «Друг непременно признает, что был неправ.» vs «После ссоры вы вместе переедете в другой город.» | — | NONE |

These are developer preferences on an unblinded development set, not ratings from users. Some preferred inputs (e.g. the Python example) assume an illustrative starting point that is not an explicit user fact. A stricter follow-up must make such details genuinely hypothetical or exclude them.

## Release gate

1. Produce two independent candidates from the same locked plan. On known questions, retain the exact question, supplied constraints, lead card and its concrete image; stop if both candidates are generic or unsupported.
2. Challenge the selector with two plausible candidates, repeated with positions reversed, not just obviously wrong alternatives. When it selects a line, preserve it verbatim. Compare against production, including the complete three-card explanation, not just the first sentence.
3. Only then run untouched questions. Reject releases that add user facts, promise outcomes, undermine the lead or swap choices for the same cards. Allow the same verdict for different cards if the reason or plausible outcome changes materially. Treat failure to produce a good candidate as an upstream failure, not a reason to run another prose polish automatically.

# Full-reading tone experiment

December 14, 2026. **34 completed Playground responses**, temperature 0.3, max 500 output tokens, six question/spread inputs (including a Polish localization spot-check and two different draws for the same choice). These are development results, not a blind benchmark, not the exact deployed prompt, and not a production deploy. One model call produced the entire response in each run.

| Condition | Model | Runs | Finding |
| --- | --- | ---: | --- |
| Short baseline with cautious future rule | GPT-4o mini | 6 | Both spreads chose drawing; generic phrasing. |
| Allow a confident, grounded everyday prediction | GPT-4o mini | 6 | Both spreads still chose drawing; the job reading ended «успех может не проявиться мгновенно, но он будет». |
| Require a small observable scene, tune opening by question type | GPT-4o mini | 6 | Swapped spreads changed the choice. Friend got a usable line; cat lost the joke and drawing was circular. |
| Exact same scene prompt | GPT-4.1 | 6 | Clearer card explanations on the paired choice. Also invented a friend's smile, changed light in the room and said the job application would be seriously considered. |
| Remove invented scenes and constrain details as well as opening | GPT-4.1 | 6 | Visible extraneous scenes decreased; the job opening still predicted «быстрое приглашение на первый этап» and the scene-to-copy issue became generic advice. |
| Give the job/how-to/joke exceptions priority | GPT-4.1 | 4 | Better friend opening, but job details still predicted unbiased evaluation and a slow process. Joke still too flat. |

## Verbatim openings from the live run

- Same question, revised GPT-4.1: «Сегодня лучше выбрать репетицию — ты получишь заряд поддержки и вдохновения от команды. В процессе появится приятное ощущение единства и радости.» / «Сегодня лучше закончить рисунок — получится заметный прогресс, и ты будешь доволен результатом.» The choice follows the cards, but both openings could be less generic.
- Friend, final GPT-4.1: «Я всё ещё придерживаюсь своей точки зрения, но хочу поговорить и понять тебя лучше». The message preserves the disagreement.
- Cat, final GPT-4.1: «Будильник эффективнее, ведь Иерофант — за порядок и чёткие ритуалы.» The joke failed; naming a card is not a punch line.
- Job, last GPT-4.1 explanation: «Решение будет приниматься строго по объективным критериям, твои навыки и опыт рассмотрят внимательно и беспристрастно.» This is not a claim that follows from the user's question and should block release.

## Recommendation

Keep the positive future tense in low-stakes readings and keep the one-call architecture. GPT-4.1 is an experiment, not yet a recommendation to switch. Next compare a single preselected prompt on untouched cases plus separately challenge the explanation with questions about decisions controlled by other people. The acceptance check must inspect the whole answer, not just the opening. Leave the live prompt and model unchanged for now.

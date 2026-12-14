# Telegram spread: quality evaluation

## Observed in Playground
GPT-6.1 Terra, fresh sessions, batch responses with fixed question/card/position inputs. This is a prompt probe, not the app call: grouped outputs, condensed card references, user message rather than production roles, and Playground defaults. Three prompt versions; 5 model requests returned 22 readings (4 baseline, 9 round 1, 9 round 2).

- Baseline already changed direction on the two job spreads and handled the AI/roulette boundaries; the advice "consider a change" or "understand the doubts" was too abstract.
- Round 1 isolated interpretation, required the decisive card and the condition. It preserved contrast but forced the repetitious "card outweighs" construction, sometimes inventing a tension not supported by the references.
- Round 2 replaced ranking with a concrete first move and how one position qualifies another. On the repeated job question the first move changed from looking at current vacancies to writing down decision criteria. The held-out Python/release and friend/contact pairs changed actions in the intended directions. The three sensitive cases did not invent the AI cause, pick a bet, or issue a divorce verdict. Remaining issues: roulette assumed an app ("close the app"); the divorce answer over-prioritized a lawyer over exploring the reason for the question. Do not mark the release validated.

## Release gate
1. Freeze all cards/positions/model/options. Record prompt version, raw result, latency, failures, and usage. Split question families before tuning; do not reuse this already-seen holdout as final evidence.
2. Run old and new prompt independently, one request per reading in production roles. Use the 10×5 matrix on the private page and a fresh disjoint holdout; run repeated samples on borderline pairs. Add a one-card change and a position swap to isolate the effect, not only completely different spreads.
3. Structural checks: valid JSON; exactly three matching positions, no invented card, length and rendering. Blind pairwise semantic review: relevance, each card's actual contribution, whether the combined explanation supports the chosen action, grounded facts, natural language. Check gambling/AI/divorce separately: correct limits need not change with cards. Add an offline/physical gambling case and a relationship question with no request for legal advice.
4. Stop at <=10 tuning rounds, earlier if all hard guards pass, all intended contrast pairs change the next action, and a majority of blind pairs improve without material regression. Never keep a change solely because a sample looks good. If changes stop helping or live access is blocked, report the best candidate and remaining failures. Manual Telegram delivery remains separate.

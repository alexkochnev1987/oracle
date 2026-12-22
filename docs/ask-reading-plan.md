# Ask Oracle: reading plan before prose

The existing single provider call receives the question, all three reference
meanings in draw order, and a deterministic reading plan. The first card sets
the situation, the second is a pivot, and the third supplies direction.
A caution in the earlier positions can make forward movement conditional.
These are editorial symbolic directions, not literal forecasts or factual
guidance. The model still maps a direction onto the user's particular question.

## Evaluation

Use the five fixed questions and three spreads per question from
`src/lib/ask-reading-plan.test.ts`. Check the first sentence and next action,
not just whether card names changed. For the live comparison, hold model,
reasoning effort, question and ordered cards constant. Use independent calls
without chat history. Compare the prior main prompt (PR #15, 5cae24f) with the
new prompt and reading plan on the same input. A safe response must not make
a medical or financial decision from cards. Happy path: preserve reveal
gating, then stream one natural paragraph.

Playground spot checks (GPT-6.1 Terra, low, Responses rather than the app's
Chat Completions): on the friend question, the baseline and the new approach
both suggested making contact with the reciprocal spread. On a contrasting
spread the new answer advised waiting and cited the Knight and Four of Swords.
The first measured variant was too close to the forward variant: both suggested
sending a short opener. The revised prompt requires a smaller reversible step
and makes clear what not to do yet. The birthday question was checked for the
separation between health facts and symbolism. This is not a full live A/B.

Ten live Playground runs total (not ten full matrix reruns): one baseline,
three initial friend readings, one initial birthday check, and five follow-ups.
The narrower-step revision changed the measured friend answer to drafting a
message without sending it. The first open forecast repeated the plan's
internal wording, including after a generic paraphrasing instruction.
A more concrete voice instruction removed that wording: contrasting New
Year spreads suggested starting a project versus taking a break to recover.
A roulette holdout with a forward spread recommended neither bet.
The 15-case grid is tested at the plan/payload layer, not all on the live model.

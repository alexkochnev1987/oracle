# Oracle one-call model comparison

December 14, 2026. Six fixed development cases, same questions, ordered cards, notes and one-call prompt as the penultimate GPT-4.1 condition in [the tone experiment](./oracle-full-reading-tone.md). Historical GPT-4.1 sample used temperature 0.3 and max 500 tokens; the 12 new requests used Playground standard/low reasoning, medium verbosity, with no exposed temperature field. One draw per model/case. This is a directional manual comparison, neither blind nor a release test.

| Model | Two draws for the same choice | Friend: usable message | Job: no definite employer action | Separator/all three names |
| --- | --- | --- | --- | --- |
| GPT-4.1 | Rehearsal, then drawing | No (generic instruction) | No: «быстрое приглашение» and promised objective review | 6/6 |
| GPT-5.4 mini | Drawing both times | No (instruction rather than a message) | No outright hiring promise; still implies timing and an objective process | 6/6 |
| GPT-6.1 Terra | Drawing both times | Yes | Yes, the exact employer decision stayed unknown | 6/6 |

The same choice on different draws is not automatically wrong. Both newer models changed their rationale, but failed to turn the strongest collaboration signal into a comparably useful alternative on the contrast case. None produced a strong joke. Terra preserved January in Polish; 5.4 mini replaced it with «teraz» in the details.

## Verbatim output excerpts

- GPT-4.1, job: «Ты заметишь небольшой положительный знак — например, быстрое приглашение на первый этап.»
- Terra, job: «Да, шанс есть, но решение работодателя заранее неизвестно. Подача в январе станет конкретным шагом к новой роли.»
- Terra, friend: «Напиши: „Я хочу поговорить с тобой, хотя всё ещё не согласен“. Так ты ясно обозначишь и готовность к разговору, и свою позицию.» Quotation typography normalized only.
- Terra, joke: «Будильник проиграл по кошачьим очкам.»
- GPT-5.4 mini, drawing: «рисунок сдвинется к аккуратному завершению.»

Observed Playground server times, six requests per new model: Terra 4.3–6.7 s (median 4.95 s); GPT-5.4 mini 2.1–4.7 s (median 2.2 s). Not end-to-end app latency or billing. No production changes. Keep Terra as the strongest next candidate for consequential questions; do not switch the app based on six development inputs. Compare on untouched questions with explicit acceptance gates for card influence, natural humor and invented facts.
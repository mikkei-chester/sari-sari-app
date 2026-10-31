---
date: 2026-10-31
status: fixed
---
# Report and Low stock showed wrong numbers

## Error message
No error shows. Seen in Mikkei's screenshots of 2026-10-31:
- Report → Busy hours labelled bars "₱48", but those are numbers of sales, not pesos.
- Low stock said Sugar had "about 5 days left" while Insights said "1 day".

## Cause
- `BarChart` shows pesos unless told `money={false}`; the Report's Busy hours chart didn't say.
- Low stock (written earlier the same day) always divided sales by 14 days. Insights divides by the days of sales history. With only 3 days of history, 14 days made every item look slower.

## Fix
- `money={false}` on the Report's chart.
- `speedDaysOf(history)` in `src/dates.ts`, used by both screens, and the same rounding down. Less than a day says "may run out today".

⚠ Not tested on the phone yet.

## Lesson
When two screens work out the same number, they should share one function. Real screenshots caught what reading the code didn't.

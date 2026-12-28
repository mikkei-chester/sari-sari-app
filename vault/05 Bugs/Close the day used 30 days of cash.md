---
date: 2026-12-19
status: fixed
---
# Close the day used 30 days of cash

## Error message
No error. With the Report left on 30 days, Close on Home expected ₱2,682 while today's drawer showed ₱0 (B1 in [[Sarry Audit 2026-12-19]]).

## Cause
The close form used `totals`, which belongs to the chosen period (1, 7 or 30 days).

## Fix
`today.tsx`: `openClose` switches the Report to Today and reads today's cash into its own state (`closeCash`), used in the form and when saving. `loadReport` also ignores a slow older load, so 30 days can't land on top of Today.

Checked on Sarry Dev: Report on 30 days (₱2,727), Close from Home expected today's ₱45. No closing was saved in the test.

## Lesson
A number that must always be about today gets its own value, never the one behind a period switch.

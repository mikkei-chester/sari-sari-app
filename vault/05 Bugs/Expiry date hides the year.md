---
status: fixed
date: 2026-12-18
---
# Expiry date hides the year

## Error message
No error. A date picked in **last** year (Dec 18, 2025) shows as "Thu, Dec 18" on the Restock sheet,
the product screen and the Pull out row, so it reads like today (Dec 18, 2026).

## Cause
`promiseDateLabel` in `src/promise.ts` (also used for expiry dates) never printed the year.

## Fix
Fixed 2026-12-18, checked on Sarry Dev ("Thu, Dec 18, 2025"): it adds the year when it isn't this year.
Same function writes the utang promise dates, so they get it too.

## Lesson
A date without a year is only safe inside the current year.

See [[Expiry dates]].

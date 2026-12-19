---
date: 2026-12-19
status: fixed
---
# Transactions and Sales records totals too low

## Error message
No error. B8 in [[Sarry Audit 2026-12-19]]: in a busy month the 7 and 30 day totals were too low.

## Cause
The totals were added up from the rows on the screen, but the list stops at 500 transactions / 300 receipts.

## Fix
The database adds up the whole period: `getTransactionTotals` and `getReceiptsSummary` in `db.ts`. The lists keep their limits. Checked on the computer with the real queries and 400 made-up receipts: ₱8,000 (the old way gave ₱5,000).

Tested on Sarry Dev 2026-12-19.

## Lesson
A list with a LIMIT is for looking, not for adding up.

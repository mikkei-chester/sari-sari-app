---
date: 2026-12-19
status: fixed
---
# Utang sales counted as Cash on Transactions

## Error message
No error. B28 in [[Sarry Audit 2026-12-19]]: the Cash total was higher than the money that came in.

## Cause
A sale put on utang is saved with the method "cash". Transactions added it to Cash, then added its payment again when the customer paid.

## Fix
`getTransactionTotals` skips sales whose receipt has a customer. The row's tag says "Utang" instead of "Cash". Checked on the computer with the real query. Tested on Sarry Dev 2026-12-19.

## Lesson
"Sold" and "money received" are two different totals. Why: [[Transactions totals are money received]].

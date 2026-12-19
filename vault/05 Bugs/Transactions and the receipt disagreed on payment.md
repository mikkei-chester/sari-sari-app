---
date: 2026-12-19
status: fixed
---
# Transactions and the receipt disagreed on payment

## Error message
No error. B9 in [[Sarry Audit 2026-12-19]]: a sale changed to GCash on Transactions still said Cash on its receipt.

## Cause
Transactions changed only the one sale (`setSalesMethod`), not its receipt.

## Fix
A sale on a receipt now uses `changeReceiptMethod`, which changes the receipt and all its sales. The question says "This changes the whole receipt R-…". One-tap sales without a receipt change alone, as before.

Tested on Sarry Dev 2026-12-19.

## Lesson
When the same fact is saved in two tables, change both in one place.

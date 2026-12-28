---
date: 2026-12-18
---
# Voided sales are kept in their own table

## Question
Undo and Void deleted the sale for good. The BIR research ([[BIR POS rules for Sarry]]) says the law against hiding sales is worded broadly. How do we keep a voided sale?

## Options
1. Add a `voided_at` column to `sales`, and skip voided rows in every query (totals, reports, streak, forecast, widgets, export).
2. Copy the row into a new `voided_sales` table, then delete it from `sales` as before.

## Decision
Option 2, built 2026-12-18. Mikkei approved "keep voided sales marked".

## Why
No existing total can get it wrong, because a voided sale is not in `sales`. Option 1 breaks a total the first time one query forgets the filter. History (Transactions, Sales records) reads both and shows voided ones crossed out. Receipt numbers are never reused.

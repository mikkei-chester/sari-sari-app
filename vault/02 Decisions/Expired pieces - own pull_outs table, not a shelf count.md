---
date: 2026-11-12
---
# Expired pieces: own pull_outs table, not a shelf count

## Question
Where do expired pieces that come off the shelf get written down?

## Options
1. A shelf count (`stock_counts`): already there, but it means "pieces gone without being recorded" (taken, miscounted).
2. An expense: but it's stock, not cash paid out; it would count the puhunan twice.
3. A new `pull_outs` table: product, quantity, `cost_each` (puhunan at that moment), `reason` ('expired').

## Decision
Option 3. Stock goes down in the same transaction, with Undo.

## Why
Expired and missing are different problems (sell first vs watch the store). `cost_each` keeps the loss in pesos right even if the puhunan changes later. `reason` leaves room for "damaged" without a new table.
Not done yet: showing the loss on the Report / Monthly report.

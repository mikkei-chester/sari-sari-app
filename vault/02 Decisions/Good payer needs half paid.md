---
date: 2026-12-19
---
# Good payer needs half paid

## Question
₱5 paid on a ₱20 utang, minutes old, already showed "Good payer" (B23 in [[Sarry Audit 2026-12-19]]). When is someone a good payer?

## Options
- Only when nothing is owed (people who pay in parts lose the badge)
- When they've paid, over time, at least as much as they still owe

## Decision
Paid at least as much as they still owe. Claude's pick while Mikkei was away: easy to change in `payerBadge` (`src/utang.ts`).

## Why
One small payment proves little, but regulars who pay in parts should keep the badge. "Slow" and "missed" work as before.

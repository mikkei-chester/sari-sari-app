---
date: 2026-12-19
status: fixed
---
# Sukli asked for the undone sale

## Error message
No error. Found in the code (B3 in [[Sarry Audit 2026-12-19]]): after Undo on Home, Sukli still used the undone sale's amount.

## Cause
`handleUndo` cleared the running total but not `lastAmount`, which Sukli falls back to.

## Fix
`index.tsx`: Undo clears `lastAmount` too. The bar then shows the sale before it, so Sukli uses that sale's own amount: `getRecentSale` now also gives `amount` (pieces × the price it was sold at). No database change.

Checked on Sarry Dev: sold a ₱10 Wallet and a ₱1,450 Cola, undid the Cola, Sukli asked for ₱10.

## Lesson
When state is reset in one place, reset every field, and check what the button does with nothing left.

---
date: 2026-10-31
---
# Out of stock at the counter - fix with a shelf count

## Question
The app says 0 left, but the item is in the customer's hand. What should Scan to sell and Counter Mode do?

## Options
1. Keep refusing the sale. Honest about the number, but stops a real sale with a customer waiting.
2. Allow stock below 0. Quick, but breaks the rule that stock can't go negative, and Low stock and reports rely on it.
3. Record a restock of 1, then sell. Quick, but it's a restock that never happened.
4. Save a shelf count of stock + 1, then sell.

## Decision
Option 4, with a button "It's here: sell it" next to Skip. Also on Snap's sold-out card, and in Counter Mode with no PIN. Claude's call (Mikkei: "your call what to fix").

## Why
The item being there means the shelf count was wrong, and that's exactly what `stock_counts` records, so the correction stays visible. No PIN in Counter Mode because the customer is waiting, and a sale brings money in. Undo returns the piece to stock, which is right, since it really is on the shelf.

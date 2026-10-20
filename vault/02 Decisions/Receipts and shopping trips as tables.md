---
date: 2026-10-20
---
# Receipts and shopping trips as their own tables

## Question
How do we keep a history of each customer's basket, and of each trip to the supplier?

## Options
1. **New tables**: `receipts` (+ `sales.receipt_id`) and `shopping_trips` + `shopping_trip_items`.
2. Work it out from times (sales close together = one customer): no new tables, but guesses wrong on busy minutes.
3. Keep the shopping list rows forever (a `trip_id` on `shopping_list`): the list gets messy.

## Decision
Option 1.
- A receipt is saved when the basket is finished: Scan to sell → Done (or Put on utang, with `customer_id`), Counter Mode → Next customer. The sales were already saved one by one; the receipt only groups them and keeps how they paid.
- "Done shopping" copies the ticked list items (name, quantity, price) into a trip, then removes them from the list.

## Why
- Exact, no guessing. Old sales without a receipt still work (they stay in Transactions).
- Trip items are a **copy**, so the history stays right even after a product is renamed or the list is cleared.
- Leaving Scan to sell without Done = no receipt (the sales are still saved). Good enough for now.

Links: [[Home and shopping feedback 2026-10-20]] · [[Data Model]]

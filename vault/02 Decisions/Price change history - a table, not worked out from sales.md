---
date: 2026-11-18
---
# Price change history - a table, not worked out from sales

## Question
Where does the [[Price change history]] come from?

## Options
- **A:** work it out from `sales.price_each` / `cost_each` (no new table, old products have history now).
- **B:** a new `price_changes` table, written when Edit, a restock with a new puhunan, or "What's the price?" changes something.

## Decision
B (Mikkei, 2026-11-18).

## Why
A only sees a change once something sells at the new price, and knows nothing at restock time. B has exact
dates and can nudge "Puhunan went up ₱14 → ₱15" right after the delivery is counted, which is the point of
the idea. Cost: history starts the day it's built, plus one new table.

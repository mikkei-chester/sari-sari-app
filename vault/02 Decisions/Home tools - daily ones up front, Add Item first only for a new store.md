---
date: 2026-11-18
---
# Home tools: daily ones up front, Add Item first only for a new store

## Question
Which 5 tools sit on Home (the rest are in More)?

## Options
- A: one fixed order for everyone.
- B: the same order, but Add Item is first while the store is new (under 30 products).

## Decision
B (Claude's call, Mikkei said "your call"). Home: **GCash & load, Restock, Low stock, Expenses, Shopping list**. Add Item = first in More; first on Home while the store has under 30 products (`NEW_STORE_PRODUCTS`). Simple mode hides Expenses, so Add Item fills the 5th spot there.

## Why
- Utang, Scan / Fast Sell and Today's report are already tabs: a Home tile for them is a wasted slot.
- Cash-in / cash-out / e-load happen many times a day in a PH store; it was hidden in More.
- Adding items is the main job in the first weeks only. `loaded` guards the count so tiles don't swap while Home opens.
Code: `dailyOps` / `otherOps` / `addItemOp` in `src/app/(tabs)/index.tsx`.

---
date: 2026-10-20
---
# Fast operations: 5 tiles + More

## Question
A user said the 12 fast-operation tiles on Home (4 per row, about 80 px wide) are too small to press. How do we make them bigger without making Home very long?

## Options
1. **5 tiles + More** (3 per row, 2 rows): the 6th tile opens a sheet with all 12.
2. 3 per row, all 12 on Home (4 rows), so you scroll more before the products.
3. Choose your own 5 in Settings + More (needs a settings screen).

## Decision
Option 1 (Mikkei, 2026-10-20). Home shows Fast Sell, Add item, Utang, Low stock, Restock + **More**. The More sheet shows all 12 with the same big tiles.
On Home's product cards, − 1 + now has its own row (40 px buttons) and **Sell is a full-width 44 px button** under it. The name always takes room for 2 lines, so the cards in a row line up.

## Why
- Bigger tap targets (closer to our 48 px rule) for helpers and older users.
- The 5 on Home are the daily jobs; the rest are a tap away.
- One list (`fastOps` in `src/app/(tabs)/index.tsx`) feeds both, so changing the order changes Home.
- Option 3 can come later on top of this.

Links: [[Home and shopping feedback 2026-10-20]] · [[Stitch sizes, product grid, More as tool cards]]

---
date: 2026-11-05
---
# Shopping list counts by the case

## Question
Mikkei: should the shopping list have bundles like Add Item? (And the Add Item pack part is a bit confusing.)

## Options
- A second pack form on the shopping list.
- Use the pack already saved on the product.
- Not now / first make packs clearer.

## Decision
Use the product's pack (Mikkei's pick), no new form. A row for a product with a pack shows a small **pcs | case** switch; in case mode − / + move by a whole case, the row says "2 cases" with "= 48 pcs", the price line "₱480 a case · ₱960", and the price box asks for one case's price (saved per piece: ÷ size, 4 decimals). Switching to cases rounds up to whole cases. New column `shopping_list.by_pack`. Quantity and price stay per PIECE, so restock (`restockBoughtShopping`), trips and totals didn't change.
How Add Item's pack works was explained in chat (one sentence: comes in a [case] of [24] → I pay ₱480 → puhunan fills in → optional whole-case price). If one step still confuses, rework that step: see [[Pack box as one sentence]].

## Why
At the supplier people buy "2 cases", not "48 pieces". Using the product's own pack means nothing new to fill in.

---
status: done
version: 1.7
---
# Sell loose items by amount from Home

## What it does (one sentence)
Hold a loose item on Home (ice, kakanin) and tap ₱5 / ₱10 / ₱20 / ₱50 to sell that much right away, or type another amount in the sheet.

## Why the store needs it
Loose items are sold by peso ("₱5 na yelo"), not by piece. Before, that meant opening the product screen and typing ([[Loose items do not track stock]] → "sell by amount"). [[Future features]] #5.

## How it works
- Home hold menu: for loose items the quick row is `AMOUNT_CHIPS` (₱5, ₱10, ₱20, ₱50) instead of Sell 1 / 5 / 10.
- "Other" → the sheet: **By amount** chips + an Other amount box + Sell, then **Or by the piece** (the old − / + count).
- `handleSellAmount` → `sell(db, product, 1, amount)` (already in db.ts): the amount is the price, no stock change, cost unknown. Same toast with Undo.
- Tap on a loose card still sells 1 at its normal price.

## Done when
- [x] Built
- [x] Phone (tested 2026-10-28): hold Ice → ₱10 → toast "Sold Ice · ₱10.00" → Undo works; Other → type 15 → Sell; the report shows the sales

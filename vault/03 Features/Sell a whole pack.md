---
status: todo
version: 1.7.0 (if built before Saturday) or 1.8
---
# Sell a whole pack

Mikkei, 2026-10-29: biscuit pack, egg tray, cigarette pack. Picked "Pack price + Sell pack". Builds on [[Tingi per-pack]] (pack name + pieces per pack, used for restocking).

## What it does
- Product form, under "Bought by the pack?": **Pack price** (optional, e.g. ₱150 for 20 sticks; can be cheaper than 20 × ₱8).
- **Tap a card = 1 piece, as now.** Hold the card (Home) → **Sell 1 pack (20 pcs) · ₱150** at the top of the menu. Same on the product screen.
- Stock goes down by 20. Sold out of whole packs (only 12 left) → the pack button is greyed with "only 12 left".
- Receipt / report: one line "Marlboro ×20 ₱150".

## How
- DB v20: `products.pack_price REAL` (NULL = no pack price → no Sell pack button).
- `sell(db, product, packSize)` with `price_each = packPrice / packSize`, so totals, tubo and reports stay right without changing `sales`.
- Later: Snap / scan answer card "1 pack" chip; a pack's own barcode (option "Both", not picked).

## Done when
- [ ] Pack price in the form (back up first: DB change)
- [ ] Sell 1 pack from the Home hold menu + product screen, with Undo
- [ ] Receipt and report show the right total
- [ ] Tested on the phone

---
status: done
version: 1.6
---
# Fast photo grid for no-barcode items

## What it does (one sentence)
On Home, the **Loose** and new **No barcode** chips show products as big photo cards, 2 per row: tap = sell 1, hold = choose how many.

## Why the store needs it
Mikkei (2026-10-26): items without a barcode (pandesal, ice candy, homemade food) are found by eye, so a big picture is the fastest way. Companion to [[Printable labels for no-barcode items]].

## How it works
- New chip **No barcode (N)** next to Loose: products with no factory barcode (none, or only our printed label code, so labelling an item doesn't hide it here).
- Loose or No barcode chosen → the list switches to `PhotoCard` (2 per row, photo about half the screen wide, name on 2 lines, big green price, stock). No photo → the category icon tile, as everywhere.
- **Tap = sell 1** (same as the small cards, sold-out still says so), **hold = the quantity sheet** (Sell 2 / 3 / 5 / 10, open the product, restock).
- Typing in search goes back to the compact grid.
- Same look as the rest (same card, shadow, fonts); `memo` so a sale redraws one card.

## Done when
- [x] Built (⚠ NOT TESTED)
- [x] Phone: tap Loose / No barcode → big photos; tap = sold 1; hold = the sheet; search → small cards again (tested 2026-11-12)

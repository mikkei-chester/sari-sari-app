---
date: 2026-11-05
---
# Product screen: action tiles

## Question
Phone screenshot of a product: 7 same-looking rows with generic outline icons in tinted circles (not Sarry's cartoon icons), "Tubo each" (information) shown like an action, Remove right under Edit. "Too much, even with dividers."

## Options
- **Action tiles:** 2×2 tiles with cartoon icons like Home's; info moves under the price; Edit to the header; Remove as quiet red text at the bottom.
- **Two short lists:** Stock (Restock, Count shelf) and More (Snap photos, Print label), cartoon icons, same moves for info / Edit / Remove.

## Decision
Action tiles (Mikkei's pick). `ActionTile` in `product/[id].tsx`: Sell 1 case (when the product has a pack), Restock, Count shelf (tracked stock), Snap photos, Print label (no factory barcode); 2 per row, an odd last one takes the row. Under the stock line: "Puhunan ₱60 · Tubo ₱20 each" (hidden in Simple mode) and the barcode. Header: ✎ (PIN) next to ☆. "Remove this product": red text at the bottom (PIN). Nothing removed: every action and fact is still there ([[Icon rule - cartoon names a thing, mark does an action]]).

## Why
Fewer lines and bigger targets; the screen reads as "the product, then what you can do with it", and the one destructive action is away from the rest.

## Update 2026-11-05: Print label says what it does
Mikkei: why no description, and does it apply to loose items? Now: "A barcode sticker, so it can be scanned" / "Print its barcode sticker again" (already has a store code) / loose: "Scanning it sells 1 at ₱10". Kept for loose items: a scan sells 1 at the product's price, so it fits fixed-price loose items (₱10 ice, repacked sugar); for ones sold by amount it's only a shelf sticker.

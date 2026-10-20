---
status: doing
version: v10
---
# Home and shopping feedback 2026-10-20

## What it does (one sentence)
Fixes from store use: bigger Home buttons, a clear shopping budget, new products from the shopping list, and receipt history.

## Why the store needs it
A user said the fast-operation cards are too small to press; a long product name broke the Sell button; the shopping list should say clearly how much will be spent; no history of what was bought or sold per customer.

## Choices (Mikkei, 2026-10-20)
- Fast operations: **5 tiles + More** sheet → [[Fast operations - 5 tiles and More]]
- Emoji: remove the ⚡ bolt in front of "1-tap counter staples" (the other emojis stay for now)
- New product on the shopping list: **finish it when stocking** (Add bought items to stock → Add product form filled in: name, puhunan, stock; scan the barcode or switch on Loose)
- Receipt history: **both**, customer purchase receipts first, then shopping trips

## Steps (one at a time, each tested on the phone)
1. [x] Home: 5 tiles + More (3 per row, bigger), no ⚡, product cards line up (name = 2 lines, − 1 + row, full-width Sell). ⚠ NOT TESTED
2. [x] Shopping list: price per item (puhunan by default, tap to change; typed items too), subtotal per row, big "Total to spend", "Bought so far", "N items have no price". A typed price becomes the product's puhunan when stocked. ⚠ NOT TESTED
3. [x] Shopping list: new items → Add product form when stocking (name, puhunan, stock filled in; barcode or "Count the stock" off for loose), + "Add as product" on each bought new row. ⚠ NOT TESTED
4. [x] Customer purchase receipts: Scan to sell (Done / Put on utang) and Counter Mode (Next customer) save a receipt; More → Receipts (Today/7/30, open, change payment, share, void with PIN). Ref. is now `R-000012`. Home quick sells stay single sales (Transactions). ⚠ NOT TESTED
5. [x] Shopping trip history: "Done shopping" (was Clear bought) saves the trip (items, prices, total), Shopping list → Past trips. ⚠ NOT TESTED

## Done when
- [ ] All 5 steps tested on the phone

## Notes / links
- [[Shopping List]] · [[Future features]] · [[Notifications]]

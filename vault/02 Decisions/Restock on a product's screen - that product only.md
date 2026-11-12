---
date: 2026-11-12
status: decided
---
# Restock on a product's screen - that product only

## The question
On a product's screen, Restock opened the same "What arrived?" list as Home, with every product in it and the "Expires" date at the bottom. Mikkei found it "kinda weird": which product does the date belong to? With two products picked, both would get the same date.

## Options I considered
- **A:** On a product's screen, show only that product, with the date as a card right under it. Home's Restock stays the many-product list (no date).
- **B:** Keep the list everywhere, and give each picked card its own "Expires" line (a date per product, Home could ask too).

## Decision
A (Mikkei: "go ahead"). Built as a `oneProduct` switch on `ProductPicker`, so the pack switch, +1 box and Last chips stay the same. The chips + day stepper moved into `ExpiryChooser`, also used by Add Item.

## Why
A product's screen is about one product, so its restock should be too: the date then plainly belongs to it. Small change, no change to how restocks are saved. `oneProduct` skips the restock draft so it never clears an unfinished Home delivery.

## When I'd revisit this
When Home / Low stock / the shopping list restock should ask for dates too: then B (a date per card) is the way.

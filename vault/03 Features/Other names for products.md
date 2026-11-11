---
status: done
version: 1.7
---
# Other names for products

## What it does (one sentence)
A product can have other names ("yelo, ice tubig" for Ice), and every product search finds it by those words too.

## Why the store needs it
Mikkei (2026-10-27): finding loose / no-barcode items is the slow part. Customers say "yelo", "pan", "sigarilyo isa", and the helper searching isn't always the one who named the product.

## How it works
- DB v14: `products.other_names` TEXT, comma-separated, saved lowercase and without repeats (`cleanOtherNames` in ProductForm). NULL = none.
- Product form: **Other names (optional)** box under the photo / name / barcode row.
- `src/search.ts` → `productMatches(product, searchText)`: name OR any other name contains the text. Used by Home search, the Catalogue and ProductPicker (Restock, Add utang, Counter Mode's Pick product).

## Done when
- [x] Built
- [x] Phone (tested 2026-10-28) (back up first: DB change): edit Ice → Other names "yelo" → Save → Home search "yelo" → Ice shows; also in the Catalogue and Restock picker

## Links
Next for loose items: sell by amount from Home ([[Future features]] #5). Later: [[Snap to identify]]. · [[Fast photo grid for no-barcode items]] · [[Printable labels for no-barcode items]]

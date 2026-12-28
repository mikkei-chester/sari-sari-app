---
status: doing
version: 1.2.0
---
# Tingi per-pack

Release item 8 ([[Release 1.2.0 - Ready for the store]]). Stock is ALWAYS counted in pieces; the pack is for restocking.
- DB v12: `products.pack_name` ("case") + `products.pack_size` (24). NULL = no pack.
- Product form → "Bought by the pack?": pack name chips (pack, case, box, tie, dozen, bundle, ream), pieces in it, pack price → puhunan each (Use). Saved with the product when pieces ≥ 2.
- Restock picker (Home Restock + Shopping list "Add bought items to stock"): a product with a pack shows **pcs | case (24)**; with case chosen, − / + count cases ("= 48 pcs"). Switching resets that row to 0.
- Product screen: In stock "50" + "2 cases + 2 pcs" (`packBreakdown` in `src/packs.ts`).
- Not done: a new pack price while restocking (there's no restock-with-price screen yet); selling a whole pack at a pack price.

## Done when
- [x] Pack saved per product, restock by pack or piece, stock in pieces, breakdown shown
- [ ] Tested on the phone (back up first: DB change)

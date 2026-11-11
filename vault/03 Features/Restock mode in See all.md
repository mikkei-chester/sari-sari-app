---
status: todo
version: after the 1.7.0 test pass
---
# Restock mode in See all

Idea from Mikkei, 2026-11-06: "Restocking... goes out to the inventory or product, then those numbers roll." Restock should happen on the real product cards, not in a separate popup list. Claude's call on where and how (Mikkei: "your call, what's best"): see [[Restock mode lives in See all, not Home]].

## What it does
A **Restock** button (Home tile, See all) opens `/catalogue` in restock mode:
1. A banner ("Restocking", Sarry with the box) and a different color so it can't be mistaken for selling. **Tapping a card never sells in this mode.**
2. Each card gets the count control from the picker: − / count / +, the `pcs | box` switch, chips (+1 box, Last: 2 box), Clear.
3. **The stock number rolls as a preview** while counting (21 to 33, `RollText`). Real stock only changes when you tap **Add to stock** at the bottom (one `restock()` per product, as `handleRestockPicked` does today), with the toast and UNDO.
4. Counts are kept as a draft (same `restock_draft` idea as the picker) so a closed app loses nothing.
5. Search and chips (All / Low stock / categories) work as in See all, so products outside Home's top 12 are all reachable.

## Keep as is
- The picker (`ProductPicker`, `mode="restock"`) stays for the quick entries: Low stock and the product page. Don't remove it.
- Selling: Home still sells 1 per tap. Nothing here touches that.

## Watch out for
- Long lists: only the row that changes may redraw (`memo` rows, stable callbacks, ~500 products test).
- The counts logic lives in `ProductPicker.tsx` now. Move the shared parts (pcs/pack, chips, draft) into one place instead of copying them.
- `announceStockMove` / `useStockMove` only play on Home's cards today; the preview roll needs its own use of `RollText`.
- Later, separate step: scan a box in restock mode = +1.

## Done when
- [ ] Restock button opens See all in restock mode (banner, color, no selling)
- [ ] Count control + chips + switch + Clear on the cards
- [ ] Stock number rolls as a preview, nothing saved until Add to stock
- [ ] Draft survives a closed app
- [ ] Toast with UNDO after Add to stock
- [ ] Works with Extra large text, dark mode, 500 products
- [ ] Tested on the phone

---
status: doing
version: 1.7.0 (if built before Saturday) or 1.8
---
# Fewer taps to restock

Mikkei, 2026-10-29: "my hand might be lazy with all that tap". Picked: one item at a time, the − / + counting, after the supplier trip.

## What it does
1. **One tap to restock (Low stock)** (changed from swipe while building: the app's swipes are 2 steps, swipe + tap, so no fewer taps than before): the row's button now says the suggested amount (**+1 case**, +8) and restocks it at once, toast "Restocked Coke +1 case (24 pcs)" with UNDO (`undoRestock`). Tap the item = the picker for another amount. `presetText` / `presetPieces` in packs.ts; `restock()` now gives back the restocks row id.
2. **Chips in the restock picker:** under each row: **+1 pack** (or case / box, if the item has a pack), **Same as last time** (the last `restocks` row for that item), so most items take 1 tap instead of tapping + many times.
3. **After the supplier trip:** already existed: Shopping list → tick what you bought → **Add bought items to stock** (1 tap for all, with the prices typed there). Now pinned at the bottom of the screen while something ticked isn't in stock (it was at the end of the list).

## How (no DB change)
- `getLastRestockAmounts(db)` → { productId: quantity } from `restocks`. Items without a pack get **+10** instead of +1 pack.
- Undo = a new `undoRestock(db, restockId)` (stock − qty + delete the row; the old puhunan isn't changed by a swipe).

## Done when
- [x] One tap on Low stock restocks with UNDO (2026-10-29, ⚠ not tested)
- [x] +1 pack (+10) / Same as last time chips in the picker (⚠ not tested)
- [x] Shopping list: Add bought items to stock pinned at the bottom (⚠ not tested)
- [ ] Tested on the phone

## Picker look (2026-11-06)
Made quieter without removing a chip: [[Restock picker - quieter, keep every chip]]. Idea still open: tap the count to type it.

## Gap found (audit 2026-11-02)
- Restock from Home still ends with an "Added to stock" popup to dismiss (`handleRestockPicked`); a toast with Undo would save that tap. [[Sarry Audit 2026-11-02]].

---
status: todo
version: 1.7.0 (if built before Saturday) or 1.8
---
# Fewer taps to restock

Mikkei, 2026-10-29: "my hand might be lazy with all that tap". Picked: one item at a time, the − / + counting, after the supplier trip.

## What it does
1. **Swipe to restock (Low stock):** swipe a row right = restock the suggested amount at once (`suggestRestock`: e.g. +1 case), toast "Restocked Coke +1 case (24)" with UNDO. No picker. The Restock button stays (to change the amount).
2. **Chips in the restock picker:** under each row: **+1 pack** (or case / box, if the item has a pack), **Same as last time** (the last `restocks` row for that item), so most items take 1 tap instead of tapping + many times.
3. **After the supplier trip:** already exists: Shopping list → tick what you bought → **Add bought items to stock** (1 tap for all, with the prices typed there). Make it easier to find: after the last tick, the button pulses once / Sarry points at it.

## How (no DB change)
- `getLastRestockAmounts(db)` → { productId: quantity } from `restocks`.
- Undo = a new `undoRestock(db, restockId)` (stock − qty + delete the row; the old puhunan isn't changed by a swipe).

## Done when
- [ ] Swipe right on Low stock restocks with UNDO
- [ ] +1 pack / Same as last time chips in the picker
- [ ] Shopping list: Add bought items to stock easy to find
- [ ] Tested on the phone

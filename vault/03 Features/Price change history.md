---
status: done
spec: agreed
version: later
group: Later
updated: 2026-12-10
---
# Price change history

Part of [[Future Roadmap]] (Later). Idea #7 in [[Future features]]: "puhunan went ₱14 → ₱15 on Oct 3", and
a warning when puhunan rises above the selling price. **Spec agreed 2026-11-18: direction B** ([[Price change history - a table, not worked out from sales]]). Not built yet.

## Why it matters
The supplier raises prices a little at a time. If the selling price doesn't follow, the tubo per piece
shrinks without anyone noticing. The owner wants to see **when** the puhunan or the price changed, and get a
nudge **at the moment** the puhunan goes up.

## What exists now (checked 2026-11-18 in [[Data Model]] and [[Code Map]])
- `sales.price_each` and `sales.cost_each`: every sale keeps the price and puhunan of that moment.
- `restocks`: quantity, date, `expires_on`. **No puhunan.** `restock(db, id, qty, newCost?)` overwrites
  `products.cost`, so the old puhunan is lost.
- Places where the price or the puhunan changes: Edit (`updateProduct`), a restock with a new puhunan
  (`restock`), "What's the price?" for a Price later product (`askPrice`).
- The product screen already has a "puhunan · tubo" line.

## Direction A: worked out from sales (no new table)
- The product screen's "puhunan · tubo" line gets a small **"Price changes ›"** link. It opens a sheet with
  one row per change, newest first: "Oct 3 · puhunan ₱14 → ₱15", "Oct 5 · price ₱18 → ₱20".
- The rows come from `sales`: walk the product's sales by date and write a row each time `price_each` or
  `cost_each` is different from the sale before.
- **Good:** no migration, and old products have a history from day one.
- **Weak:** a change only shows once something sells at the new price, dated by that sale, not the day it
  changed. Loose items (amount typed) and whole-pack sales (`pack_price / pack_size`) give odd prices, so
  they would need to be skipped. No nudge at restock time (nothing is saved then).

## Direction B: a `price_changes` table (exact, starts today)
- New table: `price_changes (id, product_id, old_price, new_price, old_cost, new_cost, changed_at, source)`,
  `source` = 'edit' | 'restock' | 'price_later'. One row only when something really changed.
- Written inside the same transaction as `updateProduct`, `restock` (new puhunan) and `askPrice`. Added to
  the backup / restore and the delete lists like the other tables.
- Same **"Price changes ›"** sheet on the product screen, with exact dates.
- **The nudge (the part that pays off):** when a restock's new puhunan is higher than the old one, Sarry's
  sheet after Done says "Puhunan went up ₱14 → ₱15. Tubo is now ₱3. **Change the price ›**". If the new
  puhunan is at or above the selling price, the line is red: "You'd lose ₱1 on each one."
- **Good:** exact, and it can warn at the right moment. **Weak:** history starts on the day it's built, plus
  one migration (a new table, nothing changes in old ones).

## Picked: B (Claude's pick, Mikkei agreed 2026-11-18)
The point of the idea is catching the puhunan going up **when the delivery comes**, and only B knows that
moment. A could show the old history once as a bonus later, but it isn't needed.

## Gaps to handle (added 2026-11-18, after the pick)
1. **Many products restocked at once** (Home's Restock tile): no nudge per product. If any puhunan went up,
   one summary after Done: "3 puhunan went up › review" → a list with the same lines as the single nudge.
2. **Shopping list:** the supplier's new price is first typed there. On "Done shopping", if a row's typed
   price differs from that product's puhunan: "Puhunan changed on 2 items. Update?" → Yes writes the new
   puhunan (and a `price_changes` row, source 'shopping'). Nothing changes without the Yes.
3. **Undo:** if a restock that changed the puhunan can be undone (check Home's Undo bar / `src/stockMoves.ts`
   first; don't assume), the undo also deletes its `price_changes` row and puts the old puhunan back.
4. **Whole-pack price (`pack_price`):** left out for now; only the piece price and puhunan are recorded.
   Add it later if Mikkei asks.
5. **Puhunan going down:** recorded like any change, but no nudge (nothing to fix).

## Found while building step 1 (2026-11-19)
- **No restock screen asks for a new puhunan.** Home, Low stock and the product screen all call
  `restock(...)` without one. The ONLY place a restock changes the puhunan is **Done shopping**
  (`restockBoughtShopping` uses the price typed on the list, without asking). So rows with
  source `restock` come from Done shopping for now.
  - Step 3's nudge ("Puhunan went up after a delivery") therefore only fires after Done shopping, unless a
    restock screen gets a puhunan box. Decide this at the start of step 3.
  - Gap 2's "nothing changes without the Yes" is not how it works today: Done shopping already overwrites
    the puhunan silently. Step 4 would ADD the question (or the nudge from step 3 covers it).
- **Gap 3 (undo): nothing to do.** Every Undo (`undoRestock`, Home / Low stock / product screen) undoes a
  restock that never changed the puhunan, and Done shopping has no Undo.
- Restore from an old backup: `restoreDatabase` runs `setUpDatabase` afterwards, so the table is added.

## Built in step 2 (2026-12-10)
- `getPriceChanges(db, id)` in `src/db.ts` (newest first, dates turned into phone time with `'localtime'`).
- Product screen: green "Price changes ›" under the puhunan · tubo line, only when the product has a change
  and Simple mode is off (same rule as the puhunan line). The sheet: one row per change, "Dec 10, 2026 · Edit",
  then "Price ₱18 → ₱20" and/or "Puhunan ₱14 → ₱15" (a missing puhunan says "none").

## Built in step 3 (2026-12-10, option A picked by Mikkei; phone-tested in Expo Go, all good)
- Decision at the start: the **product screen's** Restock sheet gets an optional "Puhunan per piece" box (filled
  with today's puhunan). Home's many-product restock and Low stock stay without one, so gap 1 (one summary) is
  not needed yet; it comes back if they ever get a puhunan box.
- `ProductPicker` `askCost`; product screen passes the new puhunan to `restock(...)`; `costNudgeFor` picks the words.
- Gap 3 is real now: Undo of that restock puts the old puhunan back and deletes its `price_changes` row
  (`undoRestock(db, id, oldCost)`).

## Built in step 4 (2026-12-10; phone-tested in Expo Go, all good)
- Correction: the puhunan was overwritten at **"Stock what I bought"** (`handleStockBought` → `restockBoughtShopping`),
  not at "Done shopping" (that one only saves the trip).
- `getShoppingCostChanges(db)` (reads only) → if any bought product's typed price ≠ its puhunan, Sarry asks
  "Puhunan changed on N items" with up to 5 lines ("Kape: ₱14.00 → ₱15.00 (tubo ₱3.00)", or "you'd lose")
  → **Keep old puhunan** (stock only) / **Update** (`restockBoughtShopping(db, true)`). No change = no question.
- These Price changes rows say "Restock" (written by `restock()`); a separate "Shopping" word was skipped.

## Done when (direction B; each step is one session, testable on the phone)
- [x] Step 1 (phone-tested in Expo Go 2026-11-19, all 7 checks OK; TEMP line removed): `price_changes` table + migration; `updateProduct`, `restock`, `askPrice` write a row when
  the price or puhunan changed (down too, gap 5); undo removes the row (gap 3); backup / restore and delete
  lists include it. Phone: edit a price → no crash, restock with a new puhunan → no crash (check rows with a
  temporary count on the product screen, removed after).
- [x] Step 2 (phone-tested in Expo Go 2026-12-10, all good): "Price changes ›" sheet on the product screen (hidden when there are none). Phone: the two
  changes from step 1 show, newest first, with dates.
- [x] Step 3 (phone-tested in Expo Go 2026-12-10, all good; Home's many-product summary not needed, see above): the nudge after a restock with a higher puhunan (+ the red "you'd lose" line), "Change the
  price ›" opens the price sheet. Phone: restock ₱14 → ₱15 on a ₱18 item → nudge; ₱18 → ₱19 → red line;
  ₱15 → ₱14 → no nudge. Home's many-product restock with 2 rises → one summary, not 2 nudges (gap 1).
- [x] Step 4 (phone-tested in Expo Go 2026-12-10, all good; it's "Stock what I bought", see above): Done shopping offers to update changed puhunan (gap 2). Phone: type a higher price on a list
  row → Done shopping → "Update?" → Yes → the product's puhunan and its Price changes sheet show it.
- [x] Decided: B (2026-11-18)

## Not in this feature
Profit per product over time, charts of prices, supplier names. Bundle prices are their own idea.

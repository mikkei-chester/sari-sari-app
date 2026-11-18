---
status: todo
spec: agreed
version: later
group: Later
updated: 2026-11-18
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

## Done when (direction B; each step is one session, testable on the phone)
- [ ] Step 1: `price_changes` table + migration; `updateProduct`, `restock`, `askPrice` write a row when
  the price or puhunan changed; backup / restore and delete lists include it. Phone: edit a price → no crash,
  restock with a new puhunan → no crash (check rows with a temporary count on the product screen, removed after).
- [ ] Step 2: "Price changes ›" sheet on the product screen (hidden when there are none). Phone: the two
  changes from step 1 show, newest first, with dates.
- [ ] Step 3: the nudge after a restock with a higher puhunan (+ the red "you'd lose" line), "Change the
  price ›" opens the price sheet. Phone: restock ₱14 → ₱15 on a ₱18 item → nudge; ₱18 → ₱19 → red line.
- [x] Decided: B (2026-11-18)

## Not in this feature
Profit per product over time, charts of prices, supplier names. Bundle prices are their own idea.

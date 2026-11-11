---
status: doing
version: 1.9.0
group: Stock
---
# Expiry dates

Part of 1.9.0 (Mikkei picked it 2026-11-12). Idea #6 in [[Future features]].

## Why it matters
Stops selling expired goods and losing money on things that went bad.

## Spec (agreed 2026-11-12)
- An expiry date belongs to a **restock** (one delivery), saved in `restocks.expires_on` ("2026-12-20", NULL = no date).
- Asked only on the **product screen's** Restock for now (Low stock, Home and the shopping list restock without a date; maybe later).
- How many of a batch are left: the oldest pieces are assumed to sell first (nothing extra to tap at the counter).
- Entering the date: chips + a day stepper, see [[Expiry date - chips and a day stepper, no date picker library]].

## Steps
1. **Save the date with a restock** (built 2026-11-12): "Expires" row in the restock picker: No date (default), 1 week, 1 month, 3 months, 6 months, 1 year; then − / + one day (hold) to match the pack.
2. **Product screen line** (built 2026-11-12): "Next to expire: Fri, Dec 20 · 8 from that batch" under the stock line; orange "Expires soon" within 7 days, red "Expired … may still be on the shelf". Oldest-sell-first guess: `nextToExpire` in `src/expiry.ts`.
3. **The bell** (built 2026-11-12): "2 expiring soon · 3 Yakult (Fri, Nov 20), 2 Tasty bread (Wed, Nov 18)", soonest first, up to 3 names; orange, red when one has already expired; tap → the soonest product's screen. Shows from 7 days before until the batch is sold or pulled out.
4. **Pull out expired** (built 2026-11-12): a red "Pull out expired" tile on the product screen (only when a batch is expired or within 7 days, new `expired` cartoon icon) → sheet with the batch's count filled in, "Puhunan lost: ₱45" while typing → Take off stock (stock − N, a `pull_outs` row, Undo toast). See [[Expired pieces - own pull_outs table, not a shelf count]].

## Later (not built)
- The loss on the Report / Monthly report ("Expired: ₱120").
- Expiry date on the other restocks (Low stock, Home, shopping list).
- A list of everything expiring (the bell goes to the soonest product only).
- The pull-out takes pieces off the OLDEST batch in the guess; if the expired batch was a newer one, the line can be a bit off until the next restock.

## Done when
- [x] Step 1 built
- [ ] Step 1 tested on the phone: restock with "1 month" (+ a few days with +), then restock again with "No date": both save, stock goes up, Undo still works
- [x] Step 2 built
- [ ] Step 2 tested on the phone: after step 1's test, the product screen shows the date + count; a restock with "1 week" turns it orange; sell down past a batch and the line moves to the next date (or goes away)
- [x] Step 3 built
- [ ] Step 3 tested on the phone: a restock with "1 week" (− a day or two) → the bell shows it; tap goes to that product; sell the batch → the alert goes away
- [x] Step 4 built
- [ ] Step 4 tested on the phone: on an expired / soon product, tap Pull out expired, keep the number, Take off stock: stock goes down, the line and the bell update; Undo puts them back; a too-big number shakes the box

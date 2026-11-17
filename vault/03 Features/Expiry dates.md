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

5. **One product's restock** (built 2026-11-12, after Mikkei's first try: on SkyFlakes' screen the restock still listed every product, so the date at the bottom didn't clearly belong to SkyFlakes): the product screen's Restock shows **only that product** ("Restock SkyFlakes Crackers", Sarry: "How many came? Then the date from the pack."), no search, no draft, and the date as a card right under it ("Expiry date, if the pack shows one"). Home's Restock stays the many-product list without a date. See [[Restock on a product's screen - that product only]].
6. **Add Item** (built 2026-11-12): step 3 shows the same date chooser once the starting stock is above 0 (starts on No date). Saved as the product's first delivery (`addStartingBatch`: a restocks row, no extra stock). Shared chooser: `src/components/ExpiryChooser.tsx`.

7. **Line + wheel** (built 2026-11-12, Mikkei's pick): the date is one line "Expires  No date ›" right under the count (restock) or the stock (Add Item); tap → a sheet with the chips + a Day | Month | Year wheel (`DateWheel`), No date / Set date. Replaces the − / + day stepper. Typing the stock in Add Item scrolls the page so the line shows above the keyboard. See [[Expiry date - a line and a wheel sheet]].

8. **Same one-item restock on Home** (built 2026-11-13, Mikkei's feedback: Home and the product screen restock felt alike but weren't): Home's hold menu, the ⋯ sheet's "Restock ›" and the sold-out toast's RESTOCK open the one-product sheet with the date. The Restock tile stays the many-product list; its Sarry line says "For an expiry date, restock from the item itself."

## Later (not built)
- The loss on the Report / Monthly report ("Expired: ₱120").
- Expiry date on the other restocks (Low stock, Home's many-product list, shopping list). (Home's one-item restocks got the date in step 8.)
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
- [x] Step 5 built
- [ ] Step 5 tested on the phone: a product screen's Restock shows only that product + the date card under it; Cancel then Home's Restock still offers an unfinished Home draft (not cleared)
- [x] Step 7 built
- [ ] Step 7 tested on the phone: the line shows above the keyboard while typing the stock in Add Item; the wheel spins and snaps (slow drag and fast flick), Feb shortens the days, "1 month" chip moves the wheels; Close keeps the old date; No date clears it; dark mode + Extra large look right
- [x] Step 6 built
- [x] Step 8 built
- [ ] Step 8 tested on the phone: on Home, hold a product → Restock: "Restock <name>" with the Expires line; with a date the product screen shows it; the Restock tile still opens "What arrived?" (no date)
- [ ] Step 6 tested on the phone: Add Item, starting stock 12 + "1 week": the new product's screen shows "Expires soon … 12 from that batch"; stock is 12 (not 24); stock 0 hides the date row

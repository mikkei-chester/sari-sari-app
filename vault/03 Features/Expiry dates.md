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
2. Product screen: "Next to expire: Fri, Dec 20 (8 left from that batch)".
3. The bell's alerts: "3 Yakult expire Fri", 7 days before.
4. "Pulled out": take expired pieces out of stock, counted as a loss.

## Done when
- [x] Step 1 built
- [ ] Step 1 tested on the phone: restock with "1 month" (+ a few days with +), then restock again with "No date": both save, stock goes up, Undo still works
- [ ] Step 2 built and tested
- [ ] Step 3 built and tested
- [ ] Step 4 built and tested

---
status: done
version: 1.3
---
# Buy these again

From [[Feedback 2026-10-21]] item 3. Shopping list → Past trips → open a trip → **Buy these again**: copies its items onto the current shopping list (same quantity and price). Items already on the list (not ticked) are skipped; a product removed since goes on as a plain name. Then "Go to the list?" (`router.navigate`, so it goes back to the list if it's already open behind).

Code: `copyTripToList(db, tripId)` in `src/db.ts` (one transaction), button in `src/app/shopping-trips.tsx`. Related: [[Shopping List]].

## Done when
- [x] Built, released in 1.3.0
- [ ] Phone: Past trips → a trip → Buy these again → Go to the list → items there; again → all skipped

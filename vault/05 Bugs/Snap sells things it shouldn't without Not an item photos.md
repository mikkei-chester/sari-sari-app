---
date: 2026-11-05
status: open
---
# Snap sells things it shouldn't without "Not an item" photos

## Error message
No error on screen. Mikkei: Snap to sell "picks the wrong item" and "sells things it shouldn't".

## Cause
Two things together:
1. "Snap sells items it knows" is **on unless turned off** (`saved !== "0"`, since `810589d` on 2026-10-29, when auto-sell became earned per item). The comment above it still said "ask mode by default", so it looked off.
2. The guard against hands, faces and the empty counter (`nothing` in `resultFor`) only works when "Not an item" photos exist (`nothingScore` is null without them). Then a hand or face that scores "sure" (0.35+; faces scored 0.3–0.5 on 2026-10-29) for an item that earned 3 right picks is sold without asking.

## Fix
`resultFor` (snap.ts): `clearWinner` and `tapWinner` (the only ways Snap sells without a tap) now need at least one "Not an item" photo. Without one Snap always shows its choices. Settings shows "Waiting: add a Not an item photo below..." under the switch when it's on and there are none. Stale comments fixed in sell.tsx, CounterMode.tsx and settings.tsx. The ON default itself is kept (a past decision).
Open until tested in Sarry Dev. Wrong picks between look-alikes: the Snap check-up and lighting correction ([[Snap that calibrates itself]] steps 6–8).

Code review 2026-11-10: the fix holds. All 6 ways Snap can sell without a tap (hands-free live and older camera, Snap tap, in Scan to sell and Counter Mode) go through `clearWinner` / `tapWinner`, which need a "Not an item" photo (`snap.ts` `resultFor`). Find and the choice lists never sell. The Snap settings "Waiting" line shows in the right case.
**Limit:** ONE "Not an item" photo of anything turns selling back on. With only an empty-counter photo, a face can still be sold. **Built 2026-11-10 (Mikkei picked both):** Snap sells by itself only with at least 2 "Not an item" photos (`MIN_NOTHING_PHOTOS` in `snap.ts`, counted by `countNothingPhotos` in `db.ts`), and every hint asks for the empty counter, your hand and your face. NOT tested on the phone. Side effect: hands-free Price check without those photos now shows 3 choices instead of the price.

## Lesson
A safety check that depends on optional data has to say what happens when the data is missing. And a comment that contradicts the code is worse than no comment: update both together.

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

## Lesson
A safety check that depends on optional data has to say what happens when the data is missing. And a comment that contradicts the code is worse than no comment: update both together.

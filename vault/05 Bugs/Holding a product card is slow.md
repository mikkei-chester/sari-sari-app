---
date: 2026-10-29
status: fixed
---
# Holding a product card is slow

## Error message
No error. Holding a card on Home "sometimes doesn't respond quickly at all" (Mikkei).

## Cause
1. React Native's `Pressable` waits **500 ms** before `onLongPress`, with nothing on the screen saying "keep holding".
2. In a scrolling list, if the finger drifts a few px during that wait, the list takes the touch as a scroll and the hold is cancelled without a word. The longer the wait, the more often that happens.
3. The held product was Home's own state, so every hold redrew ALL of Home (money card, tiles, chips, list) before the menu could appear.

## Fix
- `PressableScale`: `delayLongPress` 350 ms (`HOLD_MS`) for every holdable thing (Home cards, staples, Utang rows). While held, the card keeps shrinking slowly (0.97 → 0.92) until the hold fires, so you see it working.
- Home: the hold menu is its own component (`CardHoldMenu`, own state, opened through `openHoldRef`; the buttons' actions come from `holdActionsRef`), like `MoreOpsSheet`. Holding no longer redraws Home. It stays mounted while closed so `HoldMenu` remembers its height.

## Lesson
State lives in the smallest component that needs it ("state colocation"): a popup's open/closed state in Home redraws Home every time it opens. Also: anything that needs a wait should show progress during the wait.

Links: [[Home polish 2026-10-29]] · [[Compact product cards - 3 per row]]

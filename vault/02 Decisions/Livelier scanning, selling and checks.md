---
date: 2026-11-04
---
# Livelier scanning, selling and checks

## Question
After the tab bar, Mikkei asked for animations on "the checks, the scanning and selling" to make the app livelier. Which ones, without slowing the counter?

## Options
1. Scan lock-on + sold ✓ (+ wrong code shake, ×2 roll)
2. Floating −1 on a Home sale (+₱ under the money card later)
3. Sale done celebration on the receipt
4. Shopping list ticks
(Asked with the rule: every effect plays WHILE the action happens; camera and Sell tap stay instant.)

## Decision
All four (Mikkei picked them all). Details in design/DESIGN.md §8.
- `SoldMark` was "no animation" on purpose (seen many times a day). It now animates but never delays: the camera is ready for the next scan whatever the card is doing.
- "×2 rolls" became the row's price rolling (₱15 → ₱30) + a new row sliding in: rolling a number inside a line of text would need the row rebuilt.
- The shopping list doesn't slide rows to the bottom (`layout` in a FlatList overlapped rows: [[Shopping list rows overlap after a swipe]]); it pauses 0.45 s so the tick is seen first. The pause is a Promise around setTimeout ([[Promise around a callback]]).
- Not built: "+₱" floating under Cash in the drawer (two things moving on Home per sale could get busy).

## Why
The moments people repeat all day should answer at once and feel good (Emil Kowalski: feedback, short, ease-out); the peaks (sale done) can celebrate a little more.

## Update 2026-11-04 (later): undo, restock, Bayad, Close the day
Mikkei asked about animating the check on selling and on undo, and what else needs motion; picked all four:
- Sale ✓ on a Home card draws itself each tap.
- Undo plays the sale BACKWARDS (Emil: the exit mirrors the entrance), so it never looks like another sale: grey "+1" sinks in, stock rolls up, ↺ turns back. The basket row doesn't slide out: `exiting` in a FlatList risks the same overlap as [[Shopping list rows overlap after a swipe]]; its price rolls back down instead and the total hops.
- Restock on Home: green "+12" rises.
- Bayad and Close the day: ✓ draws + ripples, but only where it's SEEN (Mikkei: an effect behind another screen is useless): Bayad on its receipt sheet after it slides up; Close the day on the row after the popup closes.
- Kept still on purpose: search, scrolling, More, Settings, keypad, low-stock badges, Sarry.

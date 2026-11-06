---
date: 2026-11-06
---
# Restock picker - quieter, keep every chip

## Question
The restock screen (ProductPicker, `mode="restock"`) felt busy: title, Sarry's bubble, search bar, and per row a stepper, a pcs/box row and a chips row. How do we simplify it?

## Options
- **A: Quieter.** Same controls, less noise: say things once, merge the two small rows, dim the - at 0.
- **B: Tap the number.** A, plus tapping the count opens the number keypad.
- First idea (dropped): remove the "+10" / "+1 box" chips and fold the box choice away. Dropped because [[Fewer taps to restock]] built those chips on purpose (Mikkei, 2026-10-29: "my hand might be lazy with all that tap"), and the design rule says never remove or hide without asking.

## Decision
**A**, picked by Mikkei on 2026-11-06. Done: title "What arrived?", shorter Sarry bubble, Sarry 52 to 44, pcs/box + chips in one wrapping row, dimmed - at 0, search bar only past 8 restockable products (restock only). Left out on purpose: hiding Sarry's bubble after the first visit (needs a saved flag, not worth it). B (tap the number to type) is still open as a later step.

## Round 2 (same day, after the phone screenshot)
Mikkei: box/pcs needs to stand out, and "box" + "Same as last time" take too much space; undoing a +10 meant holding the -. Picked: (1) a joined **pcs | box 24** switch under the count, away from the chips; chips shortened ("+1 box", "Last: 2 box"); (2) a **Clear** link while the count is above 0. Not picked: "- undoes the last chip" (the - would change size depending on what you did last).

## Why
Most of the noise was repeated words and two stacked small rows, not features. Keeping every chip keeps restocking at 1 tap for most items.

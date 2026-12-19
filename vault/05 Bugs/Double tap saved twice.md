---
date: 2026-12-19
status: fixed
---
# Double tap saved twice

## Error message
No error. Found in the code (B15 in [[Sarry Audit 2026-12-19]]).

## Cause
Nothing stopped a second tap while the first was still saving. On the Shopping list it could add an item twice, or put the bought items in stock twice. Close the day could save two closes.

## Fix
- `shopping-list.tsx`: `saveOnce(save)` ignores taps until the running save is done.
- `today.tsx`: `savingCloseRef` does the same for Close the day.

A ref, not state: a ref changes at once, state only on the next redraw.

Checked on Sarry Dev with two taps sent together: one item, one low-stock row, stock 2 → 3 (not 4), one trip, one close in the database. The old code was not run to see the double save happen.

## Lesson
Every button that adds a row or changes stock needs this guard.

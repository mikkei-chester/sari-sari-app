# Undo instead of "Are you sure?"

## Question
Every delete asked "Are you sure?". People tap Yes without reading, so it slows the store down and protects little. Should some deletes happen at once with an UNDO instead?

## Options
1. Keep asking every time.
2. Delete at once, show "Deleted: … · UNDO" for a few seconds (like Gmail).
3. Wait to really delete until the toast is gone (risky if the app closes).

## Decision
Option 2, only where putting it back is exact and touches no money or stock:
- deleting a shopping-list item
- deleting an expense (the PIN is still asked first)
- removing a product (it's only hidden; UNDO brings it back and opens it)

Voiding a sale, deleting a payment or utang, restoring a backup and removing the PIN **keep their question**, because they change stock or money, or can't be put back exactly.

## Why
Faster for small mistakes, still safe. Undo is one global toast (`showUndo()` in `src/undo.ts`, shown by `UndoToast` in the root), so it works after the screen closes. `deleteWithUndo()` keeps a copy of the whole row (`SELECT *`), and `putBack()` inserts the same row again, with the same id and date.

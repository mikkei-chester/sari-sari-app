---
date: 2026-11-06
status: built, not tested on the phone
---
# Expenses screen - total card and quick chips

## Question
The Expenses screen was one of the oldest: a big form on top, a hidden list, no total, every reason typed by hand. How should it look?

## Options
- **A: quick chips + total.** Total card on top, tap a chip to fill the reason, type the amount, rows grouped by day. All on one screen.
- **B: list first + Add sheet.** Total and list fill the screen, a button opens a Sheet to add. More history visible, one extra tap.

## Decision
A, with a hero card (soft red, `redBg` + `darkRed` amount; red = money going out). Add button is blue (a normal action; red stays for remove / low stock). The whole screen scrolls (form is the FlatList header). Nothing removed: the drawer switch and its hint, the delete-by-tap + UNDO, and the PIN gate all stay.

## Why
Same expenses come back often (kuryente, yelo, transport), so chips save typing at the counter. A total answers "how much did I spend?" without opening the report. See [[Wallet look - Sarry list rows and own icons, not company logos]] for the same calm-list idea.

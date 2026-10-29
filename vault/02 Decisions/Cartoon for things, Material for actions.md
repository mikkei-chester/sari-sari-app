---
date: 2026-10-29
---
# Cartoon for things, Material for actions

## Question
Mikkei: "there are icons that haven't been changed" (e.g. the Shopping list still had a white cart, Material boxes and stars). Which icon goes where, so the whole app looks the same?

## Options
1. Cartoons everywhere, even on ＋ / − / close / chevrons.
2. **Cartoon for things, Material for actions** (extends "same thing = same icon").
3. Material everywhere (drop the cartoons outside Home).

## Decision
Option 2. A *thing* (a feature, a product, a place: sell, restock, low stock, checklist, QR, camera, padlock, remind, shopping list, error log, speed test) uses its cartoon everywhere: tiles, rows, cards, buttons, hold menu. A plain *action or control* (add, edit, delete, share, undo, close, ＋ / −, chevrons, ⋯, search glass in a bar) stays filled Material. Products without a photo show their category cartoon in every list (now also the Shopping list).

## Why
- Option 1: tiny cartoons on ＋ / − / close are noisy and slow to read; controls should be quiet.
- Option 3 would undo the look Mikkei liked (Home tiles, tabs).
- Option 2 = one rule anyone can apply: "is it a thing or an action?". Two new cartoons were needed: `bug` (Error log) and `speed` (Speed test).

Links: [[Scan screens polish 2026-10-29]] · [[Own icon style made with Manus]] · `design/DESIGN.md` §6

## Update (same day): actions in Sarry's style too
Mikkei: "the end goal would be all icons in Sarry style". The split stays (full-color cartoon for things, one color for actions, so white-on-green buttons and red warnings still work), but the action icons are no longer the Material font: `Icon` now draws **Sarry marks** (`src/icons/sarryMarks.ts`, ~100 drawings, round thick line + soft fill in the given color). Same names, so no screen changed. Rejected: full-color cartoons for ＋ / ✕ / › (they don't work on colored buttons and are noisy at 16 px).

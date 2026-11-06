---
date: 2026-11-06
---
# All tools sheet - quiet icon squares

## Question
Mikkei: the icons in the All tools sheet are "maybe overwhelming to the eye" in the dark. What should change?

## Options
1. **A. Quiet chips:** every icon square is the same neutral grey; the cartoon keeps its colors.
2. B. Meaningful color only: tinted squares just for tiles where the color means something (utang purple, low stock red, money green), fainter in dark.
3. Leave it as it was (a different tint per tile).

## Decision
A, first built for the big tiles (the sheet); the same day Home's small tiles got it too (Mikkei's screenshots showed the same rainbow there), so Home and the sheet match. The count bubble keeps its own color. Also: the small line under each name is a size up (11) and `textSoft`, and the GCash & load line is shorter ("Cash in/out, load") so it isn't cut off.

## Why
Each tile had two color layers (a tinted square plus a colored cartoon), and the tints were saturated and did not follow the color rules (Expenses red, Restock and Shopping both brown). With grey squares the cartoon is the one color on each tile. B needs a color choice for 15 tiles and would still fight the rules. Not done yet, to judge on a screenshot: a smaller icon square, and letting only the daily tiles (Scan, Utang, Low stock, Restock) keep a faint color. Light-mode `textMuted` (#7d8380) on white is about 3.9:1, under 4.5, which is part of why the subtitle moved to `textSoft`.


## Later the same day
Products without a photo (`Thumb` on Home) got the same grey tile instead of a tint picked from the category or name; the category cartoon carries the color. `toneForName` is now unused in `index.tsx`.

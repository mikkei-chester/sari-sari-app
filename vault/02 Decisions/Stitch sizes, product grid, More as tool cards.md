---
date: 2026-10-20
status: decided
---
# Stitch sizes, product grid, More as tool cards

## Question
Mikkei's screenshots of the Compact POS Home: "so wrong" (product names cut off, huge rows); More was a plain list. Mikkei: use the Stitch layout, and build the products grid.

## What was wrong
Our sizes were ~1.5× the Stitch code (48 px buttons, 56 px thumbs, 15-16 px text in rows) → names truncated to "Bear Bra…". The Stitch HTML (CSS px = dp) uses 10 px card padding, 44 px thumbs, 12-13 px names, 28 px steppers and Sell.

## Decision
- **Sizes from the Stitch code** on Home and More; small controls get `hitSlop` so the TAP area stays big even when the button looks small (the 48 px rule now applies to the touch area, not the drawing).
- **Products as a 2-column grid** on Home (`numColumns={2}`): photo/initials tile + stock badge, name on 2 lines, green price, − 1 + and Sell. (First step of [[Product Catalogue]].)
- **More = Stitch "Iba Pa"**: store card with Sales today · Utang · Drawer cash, "Store tools" as a 2-column grid of cards (icon, arrow, name, line, status like "Never backed up" / "Needs a PIN first"), Settings card (Settings, Lock & PIN with On/Off).

Links: [[Design References]] · [[Home - Compact POS and Stitch fonts]] · [[Design Brief]]

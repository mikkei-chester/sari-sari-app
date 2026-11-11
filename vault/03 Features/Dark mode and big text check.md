---
status: done
version: 1.2.0
---
# Dark mode and big text check

Release item 12 ([[Release 1.2.0 - Ready for the store]]), 2026-10-22. A script scanned every `makeStyles`.

**Dark mode**
- 22 text styles have no color in the style, but every one gets it where it's used (`[styles.x, { color: ... }]`) → OK.
- Only fixed color: `#7dda9c` (light green dot on the green money card) → fine in both modes.

**Big text (Extra large = 1.3×)**
- Fixed `height` on boxes with text → `minHeight` (same size normally, grows with big text): search bars (Home, Utang, Catalogue), chips (Home, Utang, Catalogue, product form), Home Scan pill, Utang Add button, Report Today/7/30 switch, Shopping list shortcuts, product form inputs + ₱ boxes.
- Product picker: 2 text sizes didn't follow the setting → `font(12)`.
- Home card price: `adjustsFontSizeToFit` (shrinks a little instead of "₱1,25…").
- Already OK: `Button` and `Input` use minHeight; icon circles are fine fixed.

## Done when
- [x] Code check + fixes
- [x] Phone: Settings → Extra large + Dark, look at Home, Utang, Report, product form, Sell receipt (tested 2026-11-12)

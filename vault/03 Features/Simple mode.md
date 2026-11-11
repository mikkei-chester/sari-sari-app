---
status: done
version: 1.2.0
---
# Simple mode

Release item 10 ([[Release 1.2.0 - Ready for the store]]). Settings → **Simple mode** switch (setting `simple_mode`, kept in the theme context like the language: `simpleMode` / `setSimpleMode` from `useTheme()`).

**Hidden when on**
- The Report tab (`href: null` in `(tabs)/_layout.tsx`)
- Home: Report, Transactions, Expenses tiles (`advanced: true` in `fastOps`), the "Drawer count ›" link
- More tab: Transactions, Insights, Close-the-day history
- Product form: the puhunan box, the tubo line, the cost help, the pack price (pack name + pieces stay)
- Product screen: Tubo each + the puhunan line

**Stays:** selling (scan, tap, Counter Mode), products, stock, restock, shopping list, utang + Bayad, the money card on Home (today's cash: Mikkei's OK), backup.

**Turning it off** asks for the PIN if one is set (`askPin`). Turning it on doesn't.

## Done when
- [x] Switch in Settings, hides the money/report parts, PIN to turn off
- [x] Tested on the phone (tested 2026-11-12)

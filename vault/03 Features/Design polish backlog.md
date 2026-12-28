---
status: todo
version: 1.4
---
# Design polish backlog

From a `sarry-design` review of the whole app (2026-10-22, from the code; no new screenshots yet). Highest impact first. Each one: describe → Mikkei OK → build → screenshot. Rules: `.claude/skills/sarry-design/SKILL.md`.

| # | Screen | Problem | Fix | Impact |
|---|---|---|---|---|
| ✓ 1 | Product screen (`product/[id]`) — done 2026-10-23 (not tested): category icon, Money price, Badges, filled icons, fonts, stat tiles (stock + pack / alert / tubo), Restock + Count shelf, all words in en.ts | Oldest style left: outline Ionicons, `fontWeight` instead of the fonts, hard-coded English pills ("out of stock", "Tubo each", "Stock and money") | Stitch tokens, `Badge` pills, filled icons, words in en.ts | High |
| 2 | Scan to sell (`sell.tsx`) | Messages and buttons in hard-coded English ("Scan an item…", "Unknown barcode", "Done", "Skip"), `fontWeight` | Same look as Counter Mode / Home, words in en.ts | High |
| 3 | Counter Mode | `fontWeight` bold + Ionicons; helpers use it all day | fonts + filled icons, sizes checked at Extra large | High |
| ✓ 4 | All animations | Checked: Reanimated (fade-ins, ✓ pop, bars, sheets, toasts) already follows the phone setting by default; only `Money`'s count-up was hand-made | Done 2026-10-23: `Money` checks `useReducedMotion()` (not tested) | Medium |
| 5 | Report (`today.tsx`) | Detail lines + Close the day row in hard-coded English, `fontWeight` | Words in en.ts, fonts | Medium |
| 6 | Product picker (restock / utang) | − / + look 34 px; 48 to tap since 2026-12-19: small for quick counting | 44 px buttons, filled icons, "Cancel" in en.ts | Medium |
| 7 | Icons everywhere | Two icon families mixed (outline Ionicons in Button / ListRow / EmptyState vs filled Material elsewhere) | Move shared components to filled Material (`mIcon`) | Medium |
| 8 | Insights, Transactions, Expenses, Closings, Find by barcode, Backup | Older style, no translations | Polish one by one when touched | Low |
| ✓ | Home + Catalogue | (from screenshots) products below the fold, red Low stock tile, initials, name colors, Take photo noise | Done: [[Calmer Home tiles and Catalogue cards]] (not tested) | High |
| 9 | Scanner controls | The 1× / 2× zoom button has no screen-reader label | `accessibilityLabel` | Low |

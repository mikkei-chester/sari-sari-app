---
status: todo
version: v9
phase: 5
---
# Phase 5: Translations and Accessibility

## What it does (one sentence)
Fills in Tagalog and Bisaya, and checks that the app works with a screen reader, in both themes, and at Extra large text.

## Why the store needs it
My parents should use the app in the language they're most comfortable with, and be able to read it without glasses.

## Done when
- [ ] Tagalog filled in (no TODO keys left)
- [ ] Bisaya filled in (no TODO keys left)
- [ ] Store terms (utang, puhunan, tubo, bayad) unchanged in all languages
- [ ] Every button and icon has `accessibilityLabel` / `accessibilityRole`
- [ ] Contrast checked in light and dark mode
- [ ] Every screen checked at Extra large text (nothing cut off)

## Notes / links
- A real speaker (me / my parents) should check the translations, not only AI.
- [[Week 2 Plan]] · [[Design Brief]]

## Gap found (audit 2026-11-02)
- `tl.ts` and `ceb.ts` are still empty, but Settings offers Tagalog and Bisaya (they show all English). About 30 English strings are typed straight into screens, not in `en.ts` (Report close-the-day sheet, Backup, Insights, Expenses, Transactions, Payment QR). [[Sarry Audit 2026-11-02]].

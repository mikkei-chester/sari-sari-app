---
date: 2026-10-29
status: fixed
---
# Sarry's tip covers the Report

## Error message
No error. On Report (and Utang), Sarry's first-time tip ("Ulat Kita…") stayed at the top while the page scrolled under it: "History ›" and the orange Close the day button were cut off behind it, and it took about a third of the screen.

## Cause
`<ScreenTip>` was placed ABOVE the `FlatList` in the screen's `View`, so it never scrolled; the list scrolled in the smaller space under it.

## Fix
Moved `<ScreenTip>` into the list's `header` (`ListHeaderComponent`) on `today.tsx` and `customers.tsx`: now it scrolls away with the page. It still disappears for good after ×.
Not changed yet (same pattern, check if it bothers): Low stock, Shopping list, Catalogue.
(The Utang "No customers yet" bubble under the tab bar was not a bug: it's in the list and scrolls; the fixed tip just pushed it down.)

## Lesson
Anything that should scroll with a list belongs inside the list (header / footer), not above it.

Links: [[Home polish 2026-10-29]]

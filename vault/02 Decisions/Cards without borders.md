---
date: 2026-10-22
---
# Cards without borders

## Question
Cards had a 1px border AND a faint shadow. Keep both? ([[Release 1.2.0 - Ready for the store]] item 5)

## Options
- Border + shadow (before).
- Shadow only, a bit wider/softer.
- Border only.

## Decision
Shadow only: `cardShadow` in `src/theme.ts` = opacity 0.07, radius 12, offset 0/3, elevation 2. Borders stay on things you type in or choose (inputs, search bars, chips).

## Why
Mikkei's ask; looks cleaner and less "boxed". Dark mode: shadows barely show, but cards (#262A28) are lighter than the background (#1B1E1D), so they still stand out.

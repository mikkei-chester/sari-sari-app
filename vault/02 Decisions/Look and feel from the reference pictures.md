---
date: 2026-10-18
status: decided
---
# Look and feel from the reference pictures

## The question
How should Sarry look? Mikkei put 6 reference pictures in `reference/` (inventory and shop apps).

## Options I considered
- **A: Plain lists and colored buttons** (what v1–v5 looked like).
- **B: The style the references share:** soft light background, white rounded cards with a soft shadow, icons in colored circles, status pills ("Low Stock"), filter chips, a search bar with a scan button inside, big numbers on a summary card.

## Decision
B, in **green + warm yellow** (reference-2), with layout ideas from reference-1 (2×2 action tiles), reference-3 (search with scan button, "Today" card with tiles) and reference-5 (chips, pills).

## Why
Green was already the app's color and fits a store; yellow gives the money numbers a warm highlight. Cards and big tiles are easy to tap at the counter. Everything lives in `src/theme.ts` (`colors`, `radius`, `cardShadow`), so it's easy to change later.

## When I'd revisit this
A bottom tab bar (references 1, 3, 6) needs the screens moved into an Expo Router tabs group, so it's left for later. Dark mode too.

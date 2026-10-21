---
date: 2026-10-21
---
# Compact product cards - 3 per row

## Question
How to fit many more products on Home ([[Release 1.2.0 - Ready for the store]] item 1)?

## Options
- A: 3 small cards per row (same card look, smaller): ~15 per screen.
- B: one-line rows: ~11 per screen, but changes the look from cards to a list.

## Decision
A (Mikkei: "your call"; tested on the phone: "all good").

## Why
Keeps the current look (rule: evolve, never redesign) and fits the most. Tap = sell 1 (UNDO in the toast covers wrong taps); hold / ⋯ = a quantity sheet (− +, ×2 ×3 ×5 ×10, Open product). No photo → category icon (`src/categoryIcon.ts`).

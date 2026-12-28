---
date: 2026-11-17
status: decided
---
# Practice store: 3 tasks that tick themselves

## Question
How should a first-time owner (never used a POS app) learn Sarry before using it on the real store?

## Options
- A video or swipe-through slides: owners skip them; Mikkei dislikes long / looping animation.
- A: Free practice: the app opens on sample data with a "Practice store" bar, the 4-stop tour once, then explore alone (~2 sessions).
- B: 3 practice tasks: same sample data and bar, plus a card on Home with 3 tasks (sell 1, put 1 on utang, restock 1) that tick themselves; the tour lights the button for the current task; "You're ready" at the end (~3 sessions).
- Sample rows marked inside the real database vs a separate database file.

## Decision
**B** (Mikkei, 2026-11-17), in a **separate database file** (`sari-sari-practice.db`), never sample rows in the real one.

## Why
Learn by doing ([[First run - do first, read less]]); Mikkei's 2026-10-23 reference liked a checklist whose steps tick themselves. A separate file means practice sales can never reach real totals, widgets (they open `sari-sari.db` by name) or backups. See [[Practice store]].

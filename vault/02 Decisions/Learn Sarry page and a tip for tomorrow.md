---
date: 2026-11-05
---
# Learn Sarry page, and a tip for tomorrow

## Question
Mikkei: "what about the Learn More about Sarry, tips, and things that would be helpful for the user?" Sarry had first-time screen tips (once), the first-run tour, the setup checklist and 8 random tips in Sarry's bubble, but nowhere to go back to.

## Options
1. A Learn Sarry page in More.
2. One tip on the Day closed shutter, picked from the store's real situation.
3. Both.

## Decision
Both (Mikkei picked both).
- `/learn` (More → Settings group → Learn Sarry): how-tos by job (Selling, Utang, Stock, Closing the day, Safety), each with **Show me** (opens the screen; brings its first-time tip back with `showTipAgain`), **Replay the tour**, 4 common questions that open and close. The closing how-to hides in Simple mode. Every step names real buttons (checked against en.ts).
- `src/tomorrowTip.ts`: backup ≥ 7 days (or never) → oldest utang over 30 days → items running low; nothing = no tip. Tapping it rolls the shutter up and opens that screen.

## Why
Tips that vanish forever after "Got it" don't help the second person who uses the phone (parents, helpers). The end of the day is when there's time to read one useful thing.

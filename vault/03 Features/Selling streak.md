---
status: doing
version: 1.6
---
# Selling streak

## What it does (one sentence)
A small flame next to the bell on Home shows how many store days in a row Sarry was used to sell, and Sarry celebrates 3, 7, 14, 30… days.

## Why the store needs it
Mikkei ([[Feedback 2026-10-24]] idea 5): something rewarding so the family keeps using Sarry every day. Kind, not nagging.

## Rules (`src/streak.ts`)
- A day counts when there was at least one sale.
- Today counts only after the first sale (in the morning the flame still shows yesterday's streak, never 0).
- Days marked [[Sarado muna]] are skipped: neither counted nor breaking. Closing with an end date remembers those days at once; "Until I open" remembers them on reopening (setting `closed_days`, `closed_from`).
- The flame shows from 2 days; tap it = what it means.
- Milestones 3, 7, 14, 30, 60, 100, 200, 365 → a celebration ("7 days in a row!") instead of the first-sale one that day (`celebrate.ts`).
- No emojis: the flame is Sarry's cartoon icon `streak`.

## Done when
- [x] Built (⚠ NOT TESTED)
- [ ] Phone: sell on two days → flame "2"; tap it; close the store a day, sell again → streak continues

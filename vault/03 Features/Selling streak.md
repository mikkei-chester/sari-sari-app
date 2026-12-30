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

## Expanded 2026-11-01 ([[Streak on its own page]])
- `/streak`: current + best, next milestone, month calendar, badges. Flame on Home opens it, also More → Streak & badges.
- Tap a past day without sales to mark it closed (`setDayClosed`).
- Home asks "Were you closed?" once a day when missed days (up to a week) would end a streak of 2 or more (`getMissedDaysToAsk`, setting `streak_asked`).
- Best is saved in `streak_best` and never drops; badges come from it, so they stay.
- 2026-11-08: badges show Sarry poses, one per milestone ([[Streak badges - Sarry poses]]); locked = faded with a lock. NOT TESTED.
- Later: habit streaks, monthly family card, Sarry outfits (new art).

## Done when
- [x] Integrated painted Sarry badges with centered day numbers and a shared locked painting. Earlier options are in [[Ribbon shields for streak badges]].
- [x] Badge upgrade (2026-12-30): own grey picture per locked badge, 3 + 2 rows, days left on the next one, new badge in the celebration. A button under the page (`__DEV__` only) plays each badge's celebration. Seen on Sarry Dev 2026-12-30 (light, Normal text).
- [ ] Check the painted badges on the phone with both earned and locked milestones.
- [x] Built (⚠ NOT TESTED)
- [ ] Page: everything in the Streak box of [[Release 1.7.0]]
- [x] Phone: sell on two days → flame "2"; tap it; close the store a day, sell again → streak continues (tested 2026-11-12)

## Gap found (audit 2026-11-02)
- Not a store job: the audit puts it after the data-safety fixes, and suggests a quieter Home entry. [[Sarry Audit 2026-11-02]].

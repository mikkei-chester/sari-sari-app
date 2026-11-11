---
status: done
version: 1.2
---
# Daily goal

Idea #14 from [[Future features]]. Settings → Store → **Daily sales goal** (₱). Home's green money card then shows "₱1,250.00 of ₱2,000.00 goal today · 62%" with a yellow bar; at 100%: "🎉 Today's goal reached!". Hidden when the 👁 hide-money is on or no goal is set.

Code: setting `daily_goal` (settings table, no new table); `ProgressBar` in `src/app/(tabs)/index.tsx`; the box in `src/app/settings.tsx`.

## Done when
- [x] Goal saved in Settings (empty / 0 = no goal)
- [x] Bar + text on the money card, hidden with hide-money
- [x] Tested on the phone (tested 2026-11-12)

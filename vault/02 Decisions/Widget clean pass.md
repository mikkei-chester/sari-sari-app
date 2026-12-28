---
date: 2026-11-13
status: decided
---
# Widget clean pass

## Question
Mikkei wants the widgets "more alive", then: "a real good look, clean, sleek, and gives what it says". How?

## Options
- **A** Sarry lives in it: her pose + a line on every widget, by the moment (Mikkei picked A first).
- **B** The day as a picture: goal bar, sales by hour, stock bars.
- After the review: a **clean pass first**, then fonts, then Sarry's pose on the Today widgets only.

## Decision
Clean pass first (Mikkei: "go ahead"), then fonts (next APK), then A but only on the two Today widgets.

## Why
- Widgets can't animate (Android draws a still picture), so "alive" = changing with the store's day, not motion.
- A big pose on every widget would make them busier, the opposite of "clean, sleek".
- The review found: 4 different header styles, empty spaces (Today small, Low stock), Close the day saying only "From 5 PM" most of the day, plain Roboto font. These made them look like app cards, not widgets.
- "Gives what it says": the widgets now redraw 3 s after a sale (one redraw after a rush), not only when leaving Sarry. The ₱0 vs ₱186 mismatch in the screenshots was the 1.8.0 app (its own data), not a bug.
- Round 2 (same day): Mikkei found the free space still too much and asked for a calendar streak (Hevy reference, [[Design References]]). Picked: **Calendar + stats** for the new streak widget (over a big-number + heat-grid version) and the **this-week strip** to fill the Today widgets (over top sellers as circles, which look empty in the morning). Shades: 3 greens by size of the day vs the month's biggest, each with its own text color (4.5 : 1+); closed days grey so a day off reads as "fine", not "missed". The widget reads `getStreak` (not `getStreakDetails`, which saves).
- Round 3 (Mikkei: "go ahead"): fonts, Sarry's moment, Low stock photos, Expiring soon. Changes from the plan, my call: **Sarry's pose became a line next to her face** (the week strip already fills the space a pose would take; a full-body pose at 24 dp can't be read). Fonts go through one `WText` piece that picks the font FILE from the weight (a custom font has one file per weight; asking Android to make Inter bold would fake it). Low stock photos are read straight from the app's photo folder (`file://`, the library supports it); the library stretches a picture to the asked size, camera photos are square so they're fine. The expiring list is one function (`getExpiringItems`) for the bell and the widget, so they never disagree.
- Not built: Utang as circles, the goal ring, selling from the home screen (writes from the widget = the 2026-11-10 "Couldn't save" risk). Parked in [[Conversations]].
- Kept: every widget, every number, every button ([[Keep all fast operations on Home]] rule). Green / purple words use the normal text color in dark mode (under 4.5 : 1 on the dark card).

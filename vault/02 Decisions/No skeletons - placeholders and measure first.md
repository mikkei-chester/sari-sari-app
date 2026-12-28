---
date: 2026-10-29
---
# No skeletons: placeholders, and measure first

## Question
Mikkei: skeleton loading for the parts that load? (After the screens were changed to load in one go: [[Promise.all and batching]].)

## Options
- Skeletons on Home, More, Report.
- No skeletons; fix the real waits (photos), and measure load times before adding anything.

## Decision
The second (Mikkei: "what could you suggest if not for skeleton loading, go ahead").
- Home, More, Report read the phone's own database: ~0.05–0.2 s. A skeleton would flash for a split second and look like MORE popping. They now load in one go and fade in.
- Photos: the category's soft color sits under every product photo on Home (`Thumb`), so a card never shows an empty box; `fadeDuration` 120 ms on Home and Catalogue photos (Android's default 300 ms made photos arrive slowly while scrolling).
- Measure: Home, More, Report, Insights print "… loaded in N ms" in the Expo terminal.

## Why
A loading screen only helps when there IS a noticeable wait (rule of thumb: show one only after ~0.25 s, so fast loads never see it). If a screen measures slow on Dad's phone, that screen gets a delayed skeleton or faster queries (Insights still reads one by one).

Links: [[Home polish 2026-10-29]] · [[UX audit 2026-10-29]]

## Changed 2026-11-17: no empty slide-ins
Mikkei kept seeing what looked like skeleton loaders when changing pages. There were none; two look-alikes:
1. Product / customer screens drew nothing (`return null`) until their read finished, so they slid in empty and popped.
   Now `src/peek.ts` remembers the last-seen row: Home, Catalogue, Scan and Sell hand the product over at the tap;
   the customer screen reuses its own last full load (name + history, never a name alone: the balance comes from
   the history, so a name alone would flash "owes ₱0"). Nothing remembered → the screen fades in once (200 ms).
2. Photos faded in over their category tile (120 ms; the product screen used Android's 300 ms), so the tiles looked
   like skeleton boxes. Now `fadeDuration={0}` on Home, Catalogue and the product screen.
Restore / Start fresh clear the memory (`forgetPeeks`).

## Changed 2026-11-18: Insights reads all at once
Insights read its 8 queries one by one (noted above as the slow one). Now `Promise.all` + one set of state, like Home / More / Report; its cards stack in ([[Stack in - remember the last load, rise in blocks]]). Test: [[Phone test 2026-11-17]].

## Asked again 2026-12-19
Mikkei: can a skeleton loader help with how pages "draw"? Recorded Sarry Dev: what looked half-drawn was mostly [[Empty grey boxes while a screen opens]] (fixed).
Still there: Transactions and Sales records stay blank about 1 s the FIRST time after the app starts. Reading the data takes only ~50 ms; the rest is drawing the rows, and Sarry Dev draws much slower than the real app.
So: look at it in the next store build first. Still blank for more than ~0.25 s there = give those two pages a skeleton.

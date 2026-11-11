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

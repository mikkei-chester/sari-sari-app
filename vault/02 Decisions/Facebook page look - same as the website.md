---
date: 2026-11-14
status: decided
---
# Facebook page look: same as the website

## Question
What cover photo and profile picture should Sarry's Facebook page use?

## Options
- **A. Same as the website:** deep green, fiesta flags, "Your sari-sari store, counted for you." with "counted" in yellow, the real Home screen and Sarry waving. Profile = the app icon (Sarry's head on Sarry green).
- **B. The store:** green awning on warm paper, Sarry behind a deep green counter, logo, "The sari-sari store app" and 4 feature chips. Profile = Sarry on a green disc with a paper ring.
Both shown on a preview page: https://claude.ai/artifact/1wi8W9gpZb6ePqE5sKyFn9

## Decision
A (Mikkei's pick, my recommendation). Files: `design/facebook/sarry-fb-cover.png` (1640 x 624) and `design/facebook/sarry-fb-profile.png` (720 x 720).

## Why
Someone who taps from Facebook to the website sees the same green, headline and Sarry, and the profile picture matches the app icon on their phone after installing. Everything important sits in the middle (x 300-1340), because the Facebook phone app cuts the cover's sides to 16:9.

## How they were made
HTML pages drawn at the exact size and saved with Playwright, using the website's fonts, `images/art/flags.svg`, `screens/home.webp`, `images/sarry/hello-end.webp` and `assets/images/android-icon-foreground.png`. Palette: [[Website palette A - one green, warm paper]]. The cover promises no download yet ("Android app · works offline").

Related: [[Website]], [[Sarry is the only character]]

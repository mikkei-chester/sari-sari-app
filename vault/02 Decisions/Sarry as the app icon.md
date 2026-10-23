---
date: 2026-10-23
---
# Sarry as the app icon

## Question
Now that there's a mascot ([[Mascot - Sarry the Tindera]]), change the logo?

## Options
- A: the home-screen app icon = Sarry's head on green; the green tag "Sarry" logo stays inside the app.
- B: keep everything (the tag is the logo and the icon).
- C: a new combined logo (the tag + Sarry).

## Decision
A (Mikkei, 2026-10-23).

## Why
A friendly face is easy to spot among other apps on the phone; the tag wordmark already works well inside the app, so it stays. Needs a clean 1024 px head on a transparent background (ChatGPT prompt) → `assets/images/icon.png` (green background) + `android-icon-foreground.png` (Android adaptive icon, head inside the middle 66% safe zone) + the monochrome icon. Takes effect with the next build.

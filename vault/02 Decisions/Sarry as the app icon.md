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

## Update 2026-10-23: done (in 1.4)
3 ChatGPT candidates → **#3** (boldest features, white collar, the tag pin; reads best at 48 px) on **Sarry green** #1B7F4B (Mikkei's pick over yellow / cream / mint).
- `assets/images/icon.png`: green square, head at ~74%.
- `android-icon-foreground.png`: transparent, head inside the middle ~60% (Android crops the edges into a circle / rounded square); `android-icon-background.png`: solid green.
- `android-icon-monochrome.png` (Android 13 themed icons): one color; light parts solid, hair / eyes cut out.
- Sources + the old tag icons in `design/app-icon/`. The splash screen and the Home header keep the tag logo.
Shows on the phone only in a real build (Expo Go has its own icon).

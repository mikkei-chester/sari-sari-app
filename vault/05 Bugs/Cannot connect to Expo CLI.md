---
date: 2026-10-18
status: open
---
# Cannot connect to Expo CLI

## Error message
"Cannot connect to Expo CLI" on the phone (Expo Go). Seen a few times on 2026-10-18 after code updates, and **often when taking a product photo** (Take photo opens the phone's camera app).

## Cause
Not confirmed. Most likely: leaving Expo Go (camera app, file picker, share menu) sends it to the background; the phone pauses/closes it or the Wi-Fi link to the computer drops. Coming back, Expo Go can't reach the dev server (`npx expo start`).

## Fix
Not fixed yet. Workaround: press `r` in the Expo terminal, or shake → Reload.
Things to try:
- Phone settings → Battery → Expo Go → Unrestricted / Don't optimize
- Phone and computer on the same Wi-Fi; if it keeps happening, `npx expo start --tunnel`
- Write down: which phone (Android/iPhone), and does it happen with the share menu / file picker too?

## Lesson
This only happens while developing with Expo Go (it's always connected to the computer). A real installed app has no dev server to lose, so customers/helpers would never see it.

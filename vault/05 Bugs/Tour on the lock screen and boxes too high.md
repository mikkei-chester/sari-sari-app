---
date: 2026-10-23
status: fixed
---
# Tour on the lock screen and boxes too high

## Error message
No error. Mikkei's screenshot: the feature tour's first tip ("Find or scan") showed **on top of the lock screen**, and its yellow lit-up box sat about one status-bar height **above** the search bar.

## Cause
1. Home started the tour after 700 ms without knowing the app was locked (the lock screen is a Modal above Home).
2. On Android, `measureInWindow` counts from just below the status bar, but the tour's Modal (`statusBarTranslucent`) draws from the very top of the screen.

## Fix
1. `AppLock` now shares `locked`; Home keeps `tourWanted` and shows the tour only when `tourWanted && !locked` (it waits for the unlock, and hides if the app locks again).
2. `Tour.tsx` adds `StatusBar.currentHeight` (Android) to every measured y.

## Lesson
An overlay must know about every other overlay (lock screen, PIN, sheets). And measured positions have a "from where?": check it against the Modal's own top.

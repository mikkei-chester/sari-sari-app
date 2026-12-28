---
date: 2026-12-19
status: fixed
---
# App closes on an address that doesn't exist

## Error message
`Fatal signal 11 (SIGSEGV)` in `libexpo-sqlite.so`, `NativeStatementBinding::getColumnNames()` (Sarry Dev; the phone falls back to its home screen).

## Cause
Not found yet. Seen 3 times on 2026-12-19, about a second after opening the link `sarisariapp-dev://home`. There is no `home` screen. It also happens straight after starting the app, without opening Train Snap.
- A guess, not checked: the app's screens are thrown away for expo-router's "not found" page, the database closes, and a query that is still running then reads memory that is gone.
- Opening a real screen by link and pressing Back, 12 times: no crash.

## Fix (built and tested on Sarry Dev 2026-12-21: 3 tries, stays on Home, no crash)
`src/app/+not-found.tsx` sends any unknown address straight to Home with `<Redirect href="/" />`. Test on Sarry Dev: open `sarisariapp-dev://home` 3 times; the app should land on Home and not close. If it still closes, the guess in Cause is wrong: read `adb logcat` again.

## Lesson
Owners don't type addresses, so this is unlikely in the store. Check the links made by the widgets and notifications all point to real screens.

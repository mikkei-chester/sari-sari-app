---
date: 2026-11-17
status: decided
---
# 64-bit only and no draw-over permission

## Question
How do we make the release app smaller and cleaner for the Play Store and the website APK?

## Options
1. Keep `arm64-v8a` + `armeabi-v7a` (works on old 32-bit phones, but the APK carries the machine code twice).
2. `arm64-v8a` only (smaller APK; phones with a 32-bit Android can't install it).
3. Remove `expo-camera` (both it and VisionCamera bring their own barcode reader), but then scanning stops working in Expo Go.

## Decision
Option 2, set in `app.json` (`expo-build-properties` → `buildArchs: ["arm64-v8a"]`). Also
`android.blockedPermissions: ["android.permission.SYSTEM_ALERT_WINDOW"]`, so the built app no longer asks for
"draw over other apps". Option 3 is parked.

## Why
- The parents' phone is 64-bit (Mikkei checked 2026-11-17).
- The 32-bit copy is the only big size win left (estimated 35-45 MB on the APK, not measured yet).
  Bundled pictures, sounds and the Snap model are only about 6 MB.
- Sarry doesn't use SYSTEM_ALERT_WINDOW. It comes from the default template, and Play reviewers would ask about it
  ([[Sarry Going Public Plan 2026-11-17]] 3.2).
- Risk: some cheap "Android Go" phones run a 32-bit Android even on a 64-bit chip. If a tester gets "App not
  installed" / "not compatible", add `armeabi-v7a` back and build again.

Related: [[Phase 6 - APK Size Trim]] · [[APK is 188 MB]] · [[Store build format]]

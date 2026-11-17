---
status: doing
version: v9
phase: 6
---
# Phase 6: APK Size Trim

## What it does (one sentence)
Makes the installed app much smaller than 188 MB.

## Why the store needs it
A small app installs and updates faster on cheap phones with little storage and mobile data.

## Done when
- [ ] Release build, `arm64-v8a` only (set in app.json 2026-11-17, needs a build to check)
- [x] Minify (R8) + shrink resources turned on, and the app still starts (since 1.2.0)
- [ ] Unused libraries removed (check `react-native-web`, `react-dom`, `expo-glass-effect`, `expo-symbols`, `@expo/ui`)
- [ ] **Same package name** (`com.mikkei.sarry`) and **same signing credentials** (EAS), so it installs as an update and the data is kept
- [ ] Size written down in [[APK is 188 MB]] (before → after)

## Notes / links
- ⚠ Right now `app.json` builds for `arm64-v8a` AND `armeabi-v7a` (v7a was kept for older 32-bit phones). Before dropping v7a, check that my parents' phone is 64-bit (almost all phones since about 2017 are).
- The size settings from v8 are already committed (v1.0.1, not built yet).
- [[Week 2 Plan]] · [[Build the Android app]]

## Gap found (audit 2026-11-02)
- The 101 MB number is from 1.3, before VisionCamera, ML Kit barcodes, fast-tflite and the 4 MB model. Today's size is unknown: write it down from the new APK. [[Sarry Audit 2026-11-02]].

## Release size pass (2026-11-17)
- `app.json`: `arm64-v8a` only, `SYSTEM_ALERT_WINDOW` blocked ([[64-bit only and no draw-over permission]]).
- `.gitignore`: the raw animation files (mp4 / webm / gif / zip / `sarry-batch2/`, about 66 MB) stay local. They were never inside the app: Metro only packs files the code `require`s (`images`, `mascot`, `models`, `sounds`, `streak-badges`, about 6 MB).
- Play's AAB sends each phone only its own parts, so there the size is already per-phone.
- Not worth it (11-09 audit): PNG → WebP, fonts, Snap model int8. Parked: remove `expo-camera` (breaks Expo Go scanning).

| Build | APK file | Settings → Apps (installed) |
|---|---|---|
| 1.2.0 (both ABIs) | ? | 101 MB |
| 1.8.0 (both ABIs) | ? | ? |
| next (arm64 only) | ? | ? |

Fill in after the next EAS build. Also check the built app has no "draw over other apps" (Settings → Apps → Sarry → Permissions / Special access).

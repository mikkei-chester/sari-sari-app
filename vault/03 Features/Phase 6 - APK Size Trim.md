---
status: todo
version: v9
phase: 6
---
# Phase 6: APK Size Trim

## What it does (one sentence)
Makes the installed app much smaller than 188 MB.

## Why the store needs it
A small app installs and updates faster on cheap phones with little storage and mobile data.

## Done when
- [ ] Release build, `arm64-v8a` only
- [ ] Minify (R8) + shrink resources turned on, and the app still starts
- [ ] Unused libraries removed (check `react-native-web`, `react-dom`, `expo-glass-effect`, `expo-symbols`, `@expo/ui`)
- [ ] **Same package name** (`com.mikkei.sarry`) and **same signing credentials** (EAS), so it installs as an update and the data is kept
- [ ] Size written down in [[APK is 188 MB]] (before → after)

## Notes / links
- ⚠ Right now `app.json` builds for `arm64-v8a` AND `armeabi-v7a` (v7a was kept for older 32-bit phones). Before dropping v7a, check that my parents' phone is 64-bit (almost all phones since about 2017 are).
- The size settings from v8 are already committed (v1.0.1, not built yet).
- [[Week 2 Plan]] · [[Build the Android app]]

## Gap found (audit 2026-11-02)
- The 101 MB number is from 1.3, before VisionCamera, ML Kit barcodes, fast-tflite and the 4 MB model. Today's size is unknown: write it down from the new APK. [[Sarry Audit 2026-11-02]].

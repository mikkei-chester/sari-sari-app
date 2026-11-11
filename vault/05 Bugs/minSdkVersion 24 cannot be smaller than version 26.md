---
date: 2026-10-28
status: fixed
---
# minSdkVersion 24 cannot be smaller than version 26

## Error message
`uses-sdk:minSdkVersion 24 cannot be smaller than version 26 declared in library [:react-native-vision-camera-resizer]` — the first local `gradlew assembleDebug` failed after 17 minutes.

## Cause
Expo's default minimum Android is 7.0 (API 24). `react-native-vision-camera-resizer` (the live camera's GPU resizer) needs Android 8.0 (API 26).

## Fix
`app.json` → `expo-build-properties` → `android.minSdkVersion: 26`, then prebuild again. Phones older than Android 8.0 (2017) can't install new Sarry versions.

## Lesson
A new native library can raise the minimum Android version. Check its `minSdk` (the build says so) before relying on it for old phones.

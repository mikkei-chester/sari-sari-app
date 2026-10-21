---
date: 2026-10-22
---
# Remove unused template libraries

## Question
Release item 13 (smaller APK): what else can go, besides the build settings in [[APK is 188 MB]]?

## Options
- Keep everything from the Expo template.
- Remove the native libraries Sarry never imports (each is still compiled into the APK).

## Decision
Removed (Mikkei OK, server stopped): `@expo/ui`, `expo-glass-effect`, `expo-symbols`, `expo-web-browser`, `expo-device`, `expo-image`.
Kept: `expo-system-ui` (dark mode on Android), `expo-linking` + `react-native-gesture-handler` (Expo Router needs them).
Added: `expo-asset`, a required peer of `expo-audio` (expo-doctor: "may crash outside of Expo Go"). expo-doctor 21/21 after.

## Why
Smaller APK, nothing used was removed. Check before re-adding any: `grep` for the import in `src/`.

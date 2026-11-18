---
status: open
date: 2026-11-18
---
# Plugin [id: 'com.android.library'] was not found

## Error message
VS Code Problems panel (source: Java), in `modules/sarry-wallet-watch/android/build.gradle` line 2:
"A problem occurred configuring root project 'android'. Plugin [id: 'com.android.library'] was not found in any of the following sources..."

## Cause
VS Code's Java / Gradle extension tries to open the small native module on its own, as if it were a whole Android project. The Android plugin only comes from the full app build (EAS, or `android/` after a prebuild), so on its own the module can't find it.

## Fix
None needed: Expo Go, `npx tsc` and EAS builds don't use this check, and the app is fine. To hide it: turn off the Java extension for this workspace, or add `"java.import.gradle.enabled": false` to `.vscode/settings.json` (not done yet; ask Mikkei).

## Lesson
An error in the Problems panel isn't always an app error: look at its "source" (here Java, not TypeScript).

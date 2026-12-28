---
status: fixed
date: 2026-11-18
---
# Plugin [id: 'com.android.library'] was not found

## Error message
VS Code Problems panel (source: Java), in `modules/sarry-wallet-watch/android/build.gradle` line 2:
"A problem occurred configuring root project 'android'. Plugin [id: 'com.android.library'] was not found in any of the following sources..."

## Cause
VS Code's Java / Gradle extension tries to open the small native module on its own, as if it were a whole Android project. The Android plugin only comes from the full app build (EAS, or `android/` after a prebuild), so on its own the module can't find it.

## Fix
None needed for the app: Expo Go, `npx tsc` and EAS builds don't use this check. Hidden 2026-11-18 (Mikkei asked): `"java.import.gradle.enabled": false` in `.vscode/settings.json`. If the error stays, run "Java: Clean Java Language Server Workspace" from the command palette, or reload the window.

## Lesson
An error in the Problems panel isn't always an app error: look at its "source" (here Java, not TypeScript).

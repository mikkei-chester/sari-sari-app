---
date: 2026-10-27
status: open
---
# Can't perform a React state update on a component that hasn't mounted yet

## Error message
"ERROR Can't perform a React state update on a component that hasn't mounted yet. This indicates that you have a side-effect in your render function that asynchronously tries to update the component. Move this work to useEffect instead." Stack: `url.then` in `node_modules/expo-router/build/fork/useLinking.native.js:127` → `ExpoRoot.js:135`. Seen in Expo Go on 2026-10-27 while testing the UX audit fixes.

## Cause
Inside **expo-router** (57.0.29), not our code. At startup it asks the phone for the link that opened the app (a Promise). When the answer comes back, it updates its own state before its navigator is on the screen yet, and React warns. Only a development check (`warnAboutUpdateOnNotYetMountedFiberInDEV`), so it shouldn't show in the APK. Likely triggered by an Expo Go reload or opening the app from a notification.

## Fix
None yet. Mikkei: it shows **when the app opens**, in red (React reports it with `console.error`, so Expo shows it red; still dev-only). We're on the newest 57 patch (57.0.29, checked 2026-10-27), so there's nothing to update to. Decision: ignore it; check that it's gone in the 1.6.0 APK. Don't edit `node_modules` (the next install undoes it).

## Lesson
Read the stack trace: if every line is in `node_modules`, the warning isn't from our code. A "DEV" warning in the stack = development only.

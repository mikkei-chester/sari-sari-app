---
status: fixed
---
# Cannot find native module 'ExpoTopicSubscriptionModule'

## Error message
`ERROR [Error: Cannot find native module 'ExpoTopicSubscriptionModule']` at `import * as Notifications from "expo-notifications"` (NotificationTaps.tsx), then `Cannot read property 'ErrorBoundary' of undefined` and "Route ... is missing the required default export" for _layout, settings and Home. The app didn't open in Expo Go.

## Cause
Since SDK 53, Expo Go on Android doesn't include the push part of expo-notifications. Just loading the library tries to find that native part and crashes, and every file that imports it (the root layout!) fails to load. Those "missing default export" warnings are a side effect, not a real problem.

## Fix
`src/notify.ts` loads the library only when NOT in Expo Go: `isRunningInExpoGo() ? null : require("expo-notifications")`, and exports it as `Notifications` (null in Expo Go). Every function checks for null first. `NotificationTaps` returns nothing in Expo Go. Settings → Reminders says "only work in the installed Sarry app".

## Lesson
A native library can work in the real build but crash Expo Go. Test new native libraries in Expo Go right away, and load such a library behind a check. Reminders can only be tested in the built APK.

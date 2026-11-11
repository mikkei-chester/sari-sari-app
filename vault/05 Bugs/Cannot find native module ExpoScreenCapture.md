---
date: 2026-11-10
status: open
---
# Cannot find native module 'ExpoScreenCapture'

## Error message
In the Expo terminal on Sarry Dev (2026-11-10), at app start:
`ERROR [Error: Cannot find native module 'ExpoScreenCapture']` at `AppLock.tsx` `refreshRecentsCover` (`require("expo-screen-capture")`), then `LOG Couldn't change the recents cover: [TypeError: Cannot read property 'allowScreenCaptureAsync' of undefined]`.

## Cause
The installed Sarry Dev was built before `expo-screen-capture` was added (Hide in recent apps, 2026-11-09), so its native part isn't in the app. The `require` inside `try/catch` stopped a crash, but expo-modules-core still prints a red ERROR when a native module is missing.

## Fix (NOT confirmed yet: reload Sarry Dev and check the terminal)
`AppLock.tsx` first asks `requireOptionalNativeModule("ExpoScreenCapture")` (from `expo`). It gives `null` quietly when the native part is missing, and then the function just returns. Same pattern as `src/walletWatch.ts`. In the new APK the module is there and Hide in recent apps works as planned.

## Lesson
`try/catch` around a `require` stops the crash but not the red error. For optional native parts, ask `requireOptionalNativeModule` first. See [[Cannot find native module ExpoTopicSubscriptionModule]], [[Hide the app in recent apps - expo-screen-capture]].

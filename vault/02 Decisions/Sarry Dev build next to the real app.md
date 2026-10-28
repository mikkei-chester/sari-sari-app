---
date: 2026-10-28
status: decided
---
# Sarry Dev build next to the real app

## Question
[[Snap to identify]] needs native code (an image model) that Expo Go can't load. How do we test it?

## Options
- **A: Keep Expo Go**: impossible for the model.
- **B: Development build with the same package** (`com.mikkei.sarry`): installs OVER the real Sarry app on the store phone.
- **C: Development build with its own package** (`com.mikkei.sarry.dev`, name "Sarry Dev"): installs next to Expo Go and the real app, with its own data.

## Decision
C. `expo-dev-client` installed; `eas.json` profile `development` (APK, internal, env `APP_VARIANT=development`); `app.config.js` changes the name + package only when `APP_VARIANT` is `development`. Build: `eas build -p android --profile development`.

## Why
The real store app and its data must never be replaced by a test build. Normal `preview` / `production` builds are unchanged.

## Later
Adding the image-model library (step 3) means one more development build.

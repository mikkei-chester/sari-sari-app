---
date: 2026-10-19
status: open
---
# APK is 188 MB

## Error message
No error. The first real Android build of Sarry (`eas build -p android --profile preview`) is about **188 MB**. Way too big for a store app (no game, no videos).

## Cause
Not confirmed yet. Most likely: the preview build is a **universal APK** = the app's machine code 4 times (arm64-v8a, armeabi-v7a, x86, x86_64). A phone only needs one (modern phones: arm64-v8a). Also no code shrinking (R8) yet.

## Fix
**Tried (2026-10-19), waiting for the next build to confirm:** installed `expo-build-properties` and set in app.json
`android.buildArchs: ["arm64-v8a", "armeabi-v7a"]` (dropped x86/x86_64 = emulators only),
`enableMinifyInReleaseBuilds: true` (R8), `enableShrinkResourcesInReleaseBuilds: true`.
Kept 32-bit `armeabi-v7a` for older helper phones; `enableBundleCompression` left off (slower start).
Version 1.0.1 / versionCode 2 so it installs as an update. If R8 makes the app crash at start → turn minify off.

Original plan:
- Build only for `arm64-v8a` (e.g. `expo-build-properties` → `android.buildArchs`, or the Gradle `reactNativeArchitectures` setting)
- Turn on R8 minify + shrink resources for release builds (`expo-build-properties`)
- Check: is 188 MB the download (APK) or the size after installing (Settings → Apps → Sarry)?
- Expected: about 30–60 MB

## Lesson
A "preview" APK is made to install anywhere, so it carries code for every kind of phone. For one store phone, build for that phone's processor only.

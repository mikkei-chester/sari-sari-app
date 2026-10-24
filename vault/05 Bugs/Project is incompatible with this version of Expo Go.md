---
status: fixed
date: 2026-10-17
feature: setup
---
# Project is incompatible with this version of Expo Go

## Error message (paste exactly)
```
Project is incompatible with this version of Expo Go
```

## What actually happened
Scanning the QR code with Expo Go showed this error instead of the app.

## Cause
`npx create-expo-app@latest` made a project on a newer Expo SDK than the Play Store's Expo Go supports (SDK 57).

## Fix
Recreated the project pinned to SDK 57:
```bash
npx create-expo-app@latest sari-sari-app --template default@sdk-57
```
See [[Pin Expo SDK 57]].

## Lesson (one line, so future me finds it)
The project's SDK must match the SDK that Expo Go on my phone supports.

## Again on 2026-10-24
The Play Store auto-updated Expo Go to SDK 58 (the project stays on SDK 57, [[Pin Expo SDK 57]]). Fix: uninstall Expo Go, install the SDK 57 one from expo.dev/go, and turn OFF auto-update for Expo Go in the Play Store. Lasting fix: a development build ("Sarry Dev", `expo-dev-client`) that doesn't depend on Expo Go.

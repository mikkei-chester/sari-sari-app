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

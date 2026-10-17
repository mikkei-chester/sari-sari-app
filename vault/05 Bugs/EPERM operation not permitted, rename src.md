---
status: fixed
date: 2026-10-17
feature: setup
---
# EPERM operation not permitted, rename src

## Error message (paste exactly)
```
EPERM operation not permitted, rename src
```

## What actually happened
`npm run reset-project` failed partway while moving the example files.

## Cause
The Expo server (`npx expo start`) was still running in another terminal. On Windows, a running program locks the files it uses, so they can't be moved or renamed.

## Fix
Stopped the Expo server (Ctrl+C in its terminal), then ran `npm run reset-project` again.

## Lesson (one line, so future me finds it)
Stop the Expo server before moving or deleting project files.

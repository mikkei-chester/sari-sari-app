---
date: 2026-11-12
status: fixed
---
# Metro has encountered an error: Cannot read properties of undefined (reading 'get')

## Error message
Sarry Dev closed by itself right after scanning the QR and loading. `adb logcat -d -b crash` (read-only) showed, 4 times between 21:15 and 21:18:
```
FATAL EXCEPTION: main  Process: com.mikkei.sarry.dev
com.facebook.react.common.DebugServerException: The development server returned response error code: 500
... "Metro has encountered an error: Cannot read properties of undefined (reading 'get'):
D:\Projects\sari-sari-app\node_modules\metro\src\node-haste\DependencyGraph.js (28:20)"
```

## Cause
Not the app: the dev server (Metro) on the PC broke while packing the code. Its lookup of "which file imports which" (`_resolutionCache` in `DependencyGraph.js`) was missing, so it answered with error 500, and a dev build closes when it gets no code. Likely Metro's file-watching memory got into a bad state while the server ran (a known Metro hiccup); maybe set off by the many new files in `assets/sarry-animations/` (guess, not proven).

## Fix
Stop the server (Ctrl+C), then `npx expo start --clear` and scan again. Worked (Mikkei, 2026-11-12). If it comes back: tell Metro to ignore `assets/sarry-animations` (block list in metro.config).

## Lesson
"The app closed by itself" on a dev build: read `adb logcat -d -b crash` first. A `DebugServerException ... 500` means the PC's server broke, not Sarry: restart it with `--clear`.

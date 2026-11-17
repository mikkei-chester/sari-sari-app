---
date: 2026-11-14
status: fixed
---
# AAPT2 Link timed out

## Error message
`Execution failed for task ':app:processDebugResources'` → `AAPT2 aapt2-8.12.0-13700139-windows Daemon #0: Link timed out, attempting to stop daemon.` The local Sarry Dev build (`npx expo run:android`) failed after 43 minutes.

## Cause
Not the code and not the resources (only 51 files, 513 KB in `res/`). The PC was out of free memory: 1.3 GB free of 16 GB, two leftover Gradle / Kotlin helpers ("daemons") holding about 3.9 GB, plus Chrome. Windows Defender was also scanning every file the build wrote. AAPT2 (the tool that packs pictures and layouts into the APK) got too little memory and time and gave up.

## Fix
- `cd android` → `.\gradlew.bat --stop` (frees the daemons' memory).
- Close Chrome and other big apps while building.
- Build again with Gradle directly (the steps in [[Local Android build]]); most tasks come from the cache, so it resumes instead of starting over.
- Optional, faster builds: Defender exclusions for `D:\Android` and `D:\Projects\sari-sari-app\android` (admin PowerShell, `Add-MpPreference -ExclusionPath "..."`).

Worked 2026-11-14: after `--stop`, `gradlew assembleDebug` passed in 31m 50s (122 MB debug APK).

## Lesson
Read the `* What went wrong:` block, not the last lines: Expo's "gradlew exited with non-zero code 1" only says that Gradle failed. A local build needs free RAM: stop old daemons and close the browser first.

Related: [[Local Android build]]

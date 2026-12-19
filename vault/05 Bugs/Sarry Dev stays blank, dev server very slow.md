---
date: 2026-12-20
status: fixed
---
# Sarry Dev stays blank, dev server very slow

## Error message
Blank screen in Sarry Dev. The Expo terminal was full of `TypeScriptParserMixin` lines, and the server took 4 to 8 seconds just to say it was running. Later on the phone: `unexpected end of stream`.

## Cause
A cleanup script left a stray comma in `src/i18n/en.ts`, so the app couldn't load. After the comma was fixed the server stayed slow (one processor core full). Why it didn't recover is not known.

## Fix
Fix the file, then restart the server: close its terminal tab (Ctrl + C was ignored), run `npx expo start`, open Sarry Dev again. The code then loaded in 17 seconds.

## Lesson
Run `npx tsc --noEmit` before opening the app on the phone. If the server stays slow after the fix, restart it instead of waiting.

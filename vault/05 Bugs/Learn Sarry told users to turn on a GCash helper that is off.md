---
status: fixed
date: 2026-12-28
---
# Learn Sarry told users to turn on a GCash helper that is off

## Error message
No error. Learn Sarry > "Can Sarry record GCash by itself?" answered "Almost. Turn on Settings > GCash helper".

## Cause
The helper was switched off on 2026-11-08 ([[Play Protect blocks APK with notification listener]]).
The Settings row is hidden, but this help text was not changed.

## Fix
New answer in `src/i18n/en.ts` (`learn.qGcashText`): type it in GCash & load; Sarry isn't connected
to GCash or Maya. Ships with 1.11. Not checked on the phone yet.

## Lesson
When a feature is switched off, search the words for its name too. If the helper comes back, change
this answer again.

---
date: 2026-10-29
status: fixed
---
# Snap remembers old photos after a restore

## Error message
None (found while checking the code, not hit yet). After restoring a backup, Snap could compare items with the wrong photos and use the old "right picks", until the app was closed.

## Cause
Snap keeps photo numbers in memory by photo id (`embeddingCache`, `nothingCache`) and the right picks (`trust`), filled once (`prepareSnap`). A restore replaces the database without restarting the app, so the same ids can now mean other photos.

## Fix
`forgetSnapMemory()` in snap.ts clears all of it; `restoreDatabase` (src/backup.ts) calls it as step 8. The next camera screen fills it again. ⚠ Not tested on the phone.

## Lesson
Anything kept in memory "for speed" must be thrown away when the data under it is replaced.

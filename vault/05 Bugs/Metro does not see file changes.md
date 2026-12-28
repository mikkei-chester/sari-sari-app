---
date: 2026-12-19
status: fixed
---
# Metro does not see file changes

## Error message
No error. Sarry Dev kept running the old code after edits, even after the app was fully restarted.

## Cause
The running dev server's file watcher stopped noticing changes (why is not known). The server still answered, but with old files: the new words were not in the bundle it sent.

## Fix
Saving the files again didn't help. Restarting the server did (Ctrl+C, then `npx expo start`), then reopening Sarry Dev.

## Lesson
Before trusting a phone test, check that something visible from the new code is really on the screen.

---
date: 2026-12-19
status: fixed
---
# Store name and goal lost on Back

## Error message
No error. Found in the code (B14 in [[Sarry Audit 2026-12-19]]).

## Cause
Settings saved the two boxes only in `onBlur` (when the cursor leaves the box). Android's Back can close the screen while the cursor is still in the box, so `onBlur` may never run.

## Fix
`settings.tsx`: a ref remembers what was typed but not saved, and leaving the screen saves it too (the function returned inside `useFocusEffect`). It uses `saveInBackground`. `more.tsx` now calls `waitForSaves()` like Home, so it shows the new name.

Checked on Sarry Dev: the first Back only hides the keyboard and the cursor stays in the box; after the second Back the name and the goal were saved, and Home and More showed the new name at once.

## Lesson
`onBlur` alone is not a safe place to save. Also save when the screen is left.

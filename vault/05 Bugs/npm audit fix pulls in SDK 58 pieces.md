---
date: 2026-12-28
status: fixed
---
# npm audit fix pulls in SDK 58 pieces

**Error message:** none. After `npm audit fix`, the lockfile had SDK 58 packages inside `expo`.
**Cause:** npm only looks at version numbers; it doesn't know we must stay on SDK 57.
**Fix:** put the old `package.json` + `package-lock.json` back, then `npx expo install --fix` (stays in SDK 57) and `npm update <package>` for the small ones.
**Lesson:** never run `npm audit fix` here. 22 warnings became 14 and the critical one is gone; the other 14 need SDK 58 or have no fix yet.

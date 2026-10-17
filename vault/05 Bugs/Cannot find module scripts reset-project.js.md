---
status: fixed
date: 2026-10-17
feature: setup
---
# Cannot find module scripts reset-project.js

## Error message (paste exactly)
```
Cannot find module scripts/reset-project.js
```

## What actually happened
Ran `npm run reset-project` a second time and got this error.

## Cause
The reset had already worked. The script moves/deletes itself when it finishes, so there was nothing left to run.

## Fix
Nothing to fix. The examples were already cleared and `src/app/index.tsx` was ready.

## Lesson (one line, so future me finds it)
If a one-time setup script is missing, check whether it already ran.

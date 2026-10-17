---
status: fixed
date: 2026-10-17
feature: setup
---
# npm error could not determine executable to run

## Error message (paste exactly)
```
npm error could not determine executable to run
```

## What actually happened
Tried to run the reset script and got this error.

## Cause
Typed `npx run reset-project` instead of `npm run reset-project`. `npx` runs a package's command; `npm run` runs a script from `package.json`.

## Fix
Used the right command:
```bash
npm run reset-project
```

## Lesson (one line, so future me finds it)
Scripts in `package.json` → `npm run <name>`. Package commands → `npx <package>`.

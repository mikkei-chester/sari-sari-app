---
status: open
date: 2026-11-10
---
# Widget placed but blank

## Error message
None shown. The "Sarry today" widget can be placed on the home screen (1.8.0 APK) but stays an empty, invisible box.

## Cause
Not found yet. A blank widget means Android never got a drawing back from the widget task (`src/widget/taskHandler.tsx`). Suspects: an error while loading the widget's files in the headless run (theme, i18n, db, `Linking.createURL`), or while reading the data. The local `android/` folder is a stale, git-ignored prebuild: ignore it, EAS makes its own.

## Fix (step 1, NOT tested: needs a new build)
`index.ts` now loads the task handler lazily inside try/catch; on any error the widget draws `src/widget/fallback.tsx` (white card, "Open Sarry", and the error text in small letters). So next time it is either the real widget or a card that tells us why. The small error text can be removed once the cause is fixed.

## Lesson
Anything that can run while the app is closed must always draw something, and say why when it can't. See [[Home screen widget]] and [[Code that runs while the app is closed]].

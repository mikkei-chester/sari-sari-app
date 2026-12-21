---
status: fixed
date: 2026-11-10
---
# Widget placed but blank

## Error message
None shown. The "Sarry today" widget can be placed on the home screen (1.8.0 APK) but stays an empty, invisible box.

## Cause
**Found 2026-11-10 (by reading the code, checked with Babel):** the React Compiler (`app.json` `experiments.reactCompiler: true`) rewrote the `Widget` component in `SarryWidget.tsx` to use `useMemoCache`. The widget library calls the widget as a plain function, not inside React, so it always threw, and Android kept the empty starting layout. The library's own error text names this exact case. Earlier guesses: A blank widget means Android never got a drawing back from the widget task (`src/widget/taskHandler.tsx`). Suspects: an error while loading the widget's files in the headless run (theme, i18n, db, `Linking.createURL`), or while reading the data. The local `android/` folder is a stale, git-ignored prebuild: ignore it, EAS makes its own.

## Fix (step 1, NOT tested: needs a new build)
`index.ts` now loads the task handler lazily inside try/catch; on any error the widget draws `src/widget/fallback.tsx` (white card, "Open Sarry", and the error text in small letters). So next time it is either the real widget or a card that tells us why. The small error text can be removed once the cause is fixed.

## Fix (step 2, NOT tested: needs a new build)
`"use no memo";` as the first line of `src/widget/SarryWidget.tsx` and `src/widget/fallback.tsx` turns the compiler off for those files. Checked by running the app's Babel setup: the old file came out compiled, the new one doesn't (and `add.tsx` still does, so the check was real). [[React Compiler and use no memo]]
Also: the widget now uses its own database connection ([[Couldn't save - NativeDatabase.prepareAsync NullPointerException]]).
Still open holes (not built): a native drawing error is only printed, never shown; a stuck database read would hit the 30 s limit before drawing (idea: give the read an 8 s limit); registering the widget task before `expo-router/entry` in `index.ts` would be safer.

## Lesson
Anything that can run while the app is closed must always draw something, and say why when it can't. See [[Home screen widget]] and [[Code that runs while the app is closed]].

## 2026-12-21
Fixed: Mikkei says the 1.9.0 store app's widgets show their numbers. Sometimes a widget looks very small: [[Widget looks tiny sometimes]].

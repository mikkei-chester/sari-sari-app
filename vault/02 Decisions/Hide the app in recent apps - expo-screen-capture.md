---
date: 2026-11-09
---
# Hide the app in recent apps - expo-screen-capture

## Question
Android's recent-apps list can show Home money and utang names before the lock screen appears. How do we hide it?

## Options
1. A cover drawn by the app when `AppState` says "background". Not reliable: on Android the state only changes after the Activity pauses, and the snapshot is taken first (checked in `AppStateModule.kt`).
2. `expo-screen-capture` `preventScreenCaptureAsync()` (the secure-window flag). Blanks the recents picture. It also blocks screenshots.
3. Do nothing.

## Decision
Option 2, installed 2026-11-09 (`expo-screen-capture ~57.0.4`, SDK 57 match). A switch **"Hide in recent apps"** in Security, **off by default**, shown only while the lock is on. Applied only when the lock is on, the switch is on, and Counter Mode is off (`refreshRecentsCover` in `src/components/AppLock.tsx`). Setting key `hide_in_recents` (`getHideInRecents` / `setHideInRecents` in `src/lock.ts`).

## Why
It is the only dependable way on Android. Off by default because blocking screenshots would surprise people (receipts, bug reports). Needs a new native build: it does not work in Expo Go. Related: the audit findings in [[2026-11-09]].

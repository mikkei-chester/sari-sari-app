---
date: 2026-10-22
---
# Automatic backup on the phone plus Save to

## Question
How to do the daily automatic backup ([[Release 1.2.0 - Ready for the store]] item 9)?

## Options
- A: daily copy in the app's own folder (keep 7) + "Save to…" (share menu → Google Drive). No library.
- B: a folder the user picks (Android folder permission). Survives uninstall, but phones behave differently.
- C: automatic Google Drive upload (Google sign-in + Drive API + Cloud project). Not in Expo Go, bigger app.

## Decision
A (Mikkei: "the best call you can do").

## Why
No install, works in Expo Go, no login. Covers mistakes (wrong restore, deletes) every day; covers a lost phone when a copy is sent to Drive. C fits the Play Store version later ([[Future Roadmap]]).

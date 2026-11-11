---
date: 2026-10-28
status: decided
---
# Error log in a file

## Question
How do problems during real testing reach Mikkei? ([[Crash reporting]])

## Options
- A: A crash service (Sentry etc.): needs internet, an account, a library.
- B: Errors in the SQLite database.
- C: A small JSON file on the phone + a screen to share it.

## Decision
C. `src/errorLog.ts` writes crashes (React Native's global handler), console.error and every "Couldn't ..." line our catch blocks already log to `error-log.json` (newest 200). More → Error log: list, Share (text file with the app version), Clear.

## Why
Offline-first, no new library, and it still works when the database is what broke.

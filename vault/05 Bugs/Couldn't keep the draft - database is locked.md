---
date: 2026-12-12
status: open
---
# Couldn't keep the draft - database is locked

## Error message
`Couldn't keep the draft: [Error: NativeStatement.finalizeAsync rejected -> Error code 5: database is locked]` (in `.expo/dev/logs/start.log`, Sarry Dev)

## Cause
Not found yet. Gemini saw it during live QA on 2026-12-12, after a Fast Refresh, while Add Product saved its draft. Likely: Fast Refresh leaves an old database handle open, so two connections write at once. Dev-only so far; not seen on the APK.

## Fix
None yet. While it happened, Save on Add Product was blocked too (Gemini, 2026-12-12). Restarting the app process cleared it.

## Lesson
If it ever shows up without a Fast Refresh, check the Add Product draft save against the transaction queue in `db.ts`.

---
date: 2026-10-18
status: decided
---
# Backup before barcode and utang

## The question
Backup was planned for v3. Should it come earlier?

## Options I considered
- **A: Keep it in v3.** Less work now, but months of real store data live only on one phone.
- **B: Do it first in v1.5.** Before typing in all the real products.

## Decision
B. Share the whole database file (`sari-sari-backup-YYYY-MM-DD.db`) with the phone's share menu (`expo-sharing`). Code in `src/backup.ts`.

## Why
A lost phone or clearing Expo Go's data would wipe everything. One backup file in Google Drive fixes that. `db.serializeAsync()` gives a complete copy even with unsaved SQLite changes.

## When I'd revisit this
If I want automatic backups, or a CSV for spreadsheets (still in v3). Restoring a file is a separate step.

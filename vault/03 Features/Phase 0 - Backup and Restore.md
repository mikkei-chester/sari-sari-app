---
status: done
version: v9
phase: 0
---
# Phase 0: Backup and Restore

## What it does (one sentence)
Saves ALL the store's data (products, sales, utang, settings, photos, QR pictures) to one file, and restores it from that file.

## Why the store needs it
Before the big redesign and before my parents use the app, nothing may get lost. A broken phone, a bad update or a wrong tap must never wipe the store's records.

## What already exists (v1.5)
- Back up: whole database + photos (`backup_photos` table in a copy) → share menu. `src/backup.ts`
- Restore: file picker → check it's a backup → replace → migrations. Tested 2026-10-18.
- CSV export (products, sales, daily summary) for spreadsheets.

## What's missing (this phase)
- The backup file says nothing about itself (when it was made, how much data, which app version).
- Restore replaces everything with no preview and no way back.
- There's no "last backup" date, so it's easy to forget.
- Backup / Restore / Export are three loose rows in More.

## Screens / UI
- New `/backup` screen: last backup ("3 days ago", red after 7 days), big **Back up now**, Restore, Export to spreadsheet.
- Restore preview before replacing: "Backup from Oct 19, 2:30 PM · 48 products · 6 customers · 1,203 sales".

## Data it reads or writes
- Backup copy only: new `backup_info` table (app version, created at, row counts).
- `settings`: `last_backup_at`.
- A safety copy of the current data, saved right before a restore.

## Done when
- [x] Backup file name has the date AND time (`sarry-backup-2026-10-19-1430.db`) and carries `backup_info` (+ `last_backup_at` saved). ⚠ NOT TESTED yet
- [x] Restore shows the preview first; older backups (no `backup_info`) still restore (counts the rows instead). ⚠ NOT TESTED yet
- [x] A safety copy is saved before every restore (`Paths.document/before-restore.db`), and "Undo last restore" brings it back (tap again = switch back). ⚠ NOT TESTED yet
- [x] `/backup` screen with the last backup date (red after 7 days / never); More has one "Backup & restore" row (Export moved there too). ⚠ NOT TESTED yet
- [x] Tested on the phone (Mikkei, 2026-10-20: "all good"): back up → change something → restore → the change is gone → undo restore → it's back

## Notes / links
- [[Week 2 Plan]] · [[Backup before barcode and utang]] · [[Files and sharing]]

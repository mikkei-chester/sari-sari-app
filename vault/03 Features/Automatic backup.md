---
status: done
version: 1.2.0
---
# Automatic backup

Release item 9. Decision: [[Automatic backup on the phone plus Save to]].
- Home → `autoBackupIfDue(db)` once when the app opens: if today's `sarry-auto-YYYY-MM-DD.db` isn't there, it's made in `Paths.document/auto-backups/` (same bytes as Back up now: database + photos + label). Keeps the newest 7. Setting `auto_backup_at`.
- Backup screen → AUTOMATIC card: on/off switch (`auto_backup` = "0" off), the list (Today / Yesterday / Mon, Oct 20), **Save to…** (share menu) and **Restore** (PIN → preview → Replace, same as a file; Undo last restore works).
- Settings → Backup row: "Last automatic backup: Oct 22, 8:05 AM".
- The "Last backup" warning still counts only backups that were SHARED (a copy only on the phone isn't safe from losing it).

## Done when
- [x] Daily copy, keep 7, on/off, Save to…, Restore, last time in Settings
- [x] Restore tested on the phone: open app (auto copy made) → add a fake product → Backup → Restore "Today" → the fake product is gone → Undo last restore → it's back (tested 2026-11-12)

## Gap found (audit 2026-11-02)
- Automatic copies live only in the app folder (lost phone or uninstall = gone). `last_backup_at` is set even when the share menu was cancelled, so the screen, the reminder and the setup step can say "backed up" when nothing left the phone. Restore and Start fresh share one safety copy (`before-restore.db`). Risks 2 and 3 in [[Sarry Audit 2026-11-02]].

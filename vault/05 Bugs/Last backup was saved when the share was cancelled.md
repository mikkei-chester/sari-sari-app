---
date: 2026-11-02
status: fixed
---
# Last backup was saved when the share was cancelled

## Error message
No error. "Last backup: today" even when the share menu was closed without saving anywhere. Found in [[Sarry Audit 2026-11-02]] (risks 2 and 3).

## Cause
- Android doesn't tell the app whether the share menu was cancelled, and `backUpDatabase` set `last_backup_at` after it anyway. The Backup screen, the reminder and the setup guide all believed it.
- Restore and Delete all products wrote the same safety file (`before-restore.db`), so one could erase the other's undo.

## Fix
- After the share menu (Back up now, or saving an automatic copy): "Did the backup save?" → only "Yes, it's saved" calls `markBackupSaved`.
- Delete all products has its own `before-start-fresh.db` and its own button, Undo delete all products (`undoStartFresh`; the file is deleted after use). Commit c0045ab.

⚠ Not tested on the phone yet. Test: Back up now → cancel the share → answer No → Last backup keeps the old date.

## Lesson
When the phone can't tell us something happened, ask the person, and only count a yes.

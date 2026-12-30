---
date: 2026-12-30
status: fixed
---
# Merge committed with conflict markers

## Error message
None. The commit went through, with `<<<<<<<`, `=======` and `>>>>>>>` lines left in `01 Dev Log/2026-12-29.md`.

## Cause
The check for markers and the commit were chained with `;`, so the commit ran even though the check found them. `git add` marks a conflict as solved without looking inside the file.

## Fix
Kept both sides, removed the markers, made a follow-up commit (not pushed in between).

## Lesson
Before committing a merge, run the marker check on its own and read the result. `git diff --check` finds leftover markers.

---
date: 2026-12-20
status: fixed
---
# Opening early kept the closed days

## Error message
No error. Close until Dec 22, open again on Dec 20: Dec 20, 21 and 22 still counted as closed for the [[Selling streak]].

## Cause
`closeStore` writes all the closed days at once. `openStore` only added days, it never took the coming ones off.

## Fix
`openStore` in `src/closed.ts` keeps only the days before today.

## Lesson
When one button writes days ahead, its undo must remove them too.

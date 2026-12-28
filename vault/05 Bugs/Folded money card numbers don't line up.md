---
date: 2026-12-20
status: fixed
---
# Folded money card numbers don't line up

## Error message
No error. On Home's folded money card, ₱0.00 was bigger and lower than ₱2,430.00 next to it.

## Cause
Each number had its own third of the row and shrank by itself (`adjustsFontSizeToFit`), so a short one stayed big and the long ones got small.

## Fix
`FoldedNumbers` in `src/app/(tabs)/index.tsx`: works out ONE text size that fits all three, and each number is as wide as it needs.

## Lesson
Numbers that stand side by side need one shared size. `adjustsFontSizeToFit` is for a number that stands alone.

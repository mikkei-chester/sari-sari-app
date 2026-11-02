---
date: 2026-11-02
status: fixed
---
# Loose items tag doesn't show under Loose

## Error message
No error. Changing a product's tag (category) to "Loose items" and saving: the item doesn't show when tapping the Loose chip on Home.

## Cause
Sarry had two different "loose" ideas. The **Loose chip** lists products with *Count the stock* off. The **"Loose items" tag** is only a category. Changing the tag left Count the stock on, so the chip skipped it.

## Fix
`ProductForm.tsx` `chooseCategory`: picking `LOOSE_CATEGORY` (new in `db.ts`) turns Count the stock off and shows a short note (it can be turned back on, e.g. for eggs). Commit 327285b. Not tested on the phone yet.

## Lesson
When two things in the app share a word, check they mean the same thing in the code.

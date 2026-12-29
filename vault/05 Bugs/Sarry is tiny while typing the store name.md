---
status: fixed
date: 2026-12-29
---
# Sarry is tiny while typing the store name

## Error message
None. On the first setup page, Sarry became very small when the keyboard opened. Found by Mikkei.

## Cause
`src/app/welcome.tsx` gave the store picture a fixed height of 130 while typing. The title and the counter used 96 of it, so Sarry got about 46.

## Fix
The page measures the room that is really left (`onLayout` on the ScrollView). While typing, the title and the small BIR note wait, and Sarry is drawn bigger behind the counter. All of it comes back when the keyboard closes.

## Lesson
Measure the free space instead of guessing one number, and look at a page with the keyboard open too.

---
date: 2026-12-29
status: fixed
---
# The camera isn't showing a picture on a working camera

## Error message
"The camera isn't showing a picture." + Try again, on a black box, 8 seconds after opening Scan to sell. The camera was fine.
Error log: `Couldn't show the camera picture (performance, back)`. New in 1.11, never sent to testers.

## Cause
The 8-second clock in `LiveScanner.tsx` never asked if the picture had come. The picture came first and hid the message, then the clock ended and showed it anyway.

## Fix
When the clock ends it checks `pictureCameRef` first. The message is white now too (it was dark text on black in light mode).
Seen on the Infinix: the picture stays past 8 seconds. The message itself, in white, was not seen again.

## Lesson
A timer keeps running after the thing it waits for has happened. Stop it, or check again when it ends. And wait longer than the timer when testing.

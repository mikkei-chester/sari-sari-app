---
date: 2026-11-01
status: fixed
---
# Counter Mode started without the PIN

## Error message
None. Mikkei: after setting the PIN, you could easily go into Counter Mode.

## Cause
Only LEAVING Counter Mode asked for the PIN. Starting it needed one tap, and on 2026-10-31 the tile on Home and More was changed to go straight to a Start popup, which made it easier still.

## Fix
`useAskStartCounter(askPin)` and the button in Lock & PIN ask with `{ always: true }`: the PIN or fingerprint every time, even right after setting the PIN. No PIN set: it offers to set one.

⚠ Not tested on the phone yet.

## Lesson
A locked mode should have the same lock on both doors.

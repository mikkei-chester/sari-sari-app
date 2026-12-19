---
date: 2026-12-19
status: fixed
---
# Cancel under the gesture bar (KeyboardSafe padding)

## Error message
No error. Cancel in Scan to sell's utang picker ran to the bottom edge, under Android's gesture bar (B22 in [[Sarry Audit 2026-12-19]]).

## Cause
`KeyboardAvoidingView` with `behavior="padding"` sets its own `paddingBottom` (0 with no keyboard), so the one passed in `style` was lost.

## Fix
`KeyboardSafe.tsx`: the `style` goes on a View inside it.

Checked on Sarry Dev at Extra large. Home, Expenses and the close form (same wrapper) look right.

## Lesson
Don't give a KeyboardAvoidingView a paddingBottom; put it on a View inside.

---
date: 2026-12-20
status: fixed
---
# Keyboard doesn't open in a popup

## Error message
None. In Close the day, the "Cash in the drawer now" box was chosen but no keyboard came up.

## Cause
`autoFocus` inside a `Modal`: on Android it runs before the popup is really on screen, so Android ignores the request for a keyboard.

## Fix
No `autoFocus`. The popup's `onShow` waits 0.1 s, then calls `focus()` on the box (`countRef` in `today.tsx`).

## Lesson
In a `Modal`, focus a box from `onShow`, not with `autoFocus`. Other popups may have the same problem; not checked.

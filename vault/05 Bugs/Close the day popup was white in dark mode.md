---
status: fixed
---
# Close the day popup was white in dark mode

## Error message
No error. In dark mode the "Close the day" count popup (Report) had a white background with light text.

## Cause
It is a full-screen `Modal` and nothing inside set a background color, so the Modal's own white showed through.

## Fix
`KeyboardSafe` inside it gets `style={styles.modalBackground}` (`colors.background`) in `src/app/(tabs)/today.tsx`. NOT tested on the phone yet.

## Lesson
A full-screen `Modal` has no theme: give its top view `colors.background`.

---
date: 2026-12-29
status: fixed
---
# Dark clock on the green awning

## Error message
None. In light mode the phone's clock and battery were dark on the setup's green awning (contrast 2.8, should be 4.5 or more).

## Cause
`_layout.tsx` picks dark icons for every screen in light mode. The awning is green in both modes.

## Fix
`Awning.tsx` shows its own `<StatusBar style="light" />`, only while its screen is in front (`useIsFocused`),
because Backup & restore opens on top of it and that page is light. Seen on the Infinix: white on setup, dark on Backup, white again after Back.

## Lesson
After a USB drop the app can keep running the old code without saying so. Restart it before deciding a fix doesn't work.

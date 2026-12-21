---
date: 2026-12-21
status: open
---
# Couldn't update the widget - Access to closed resource

## Error message
In the Metro log (Sarry Dev, 2026-12-21): `Couldn't update the widget: [Error: Call to function 'NativeDatabase.prepareAsync' has been rejected. → Caused by: Access to closed resource]`

## Cause
Not proven. It showed up after a Fast Refresh (`Android Bundled 300ms index.ts (1 module)`, from editing `en.ts`). Guess: Fast Refresh threw away the old database handle while a widget refresh still held it, like [[Couldn't keep the draft - database is locked]] (also only after a Fast Refresh). Saving and selling kept working; only that one widget refresh failed.

## Fix
None yet. Check on the installed 1.10.0 (no Fast Refresh there): sell a few times with widgets on the home screen and look at More → Error log for "Couldn't update the widget". If it shows there, it's a real bug.

## Lesson
(after the check)

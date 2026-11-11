---
date: 2026-11-03
status: fixed
---
# ScreenStackFragment crash after Save

## Error message
`java.lang.IllegalStateException: ScreenStackFragment …` at `com.swmansion.rnscreens.ScreenStackFragment.canNavi…` ← `ScreenStackHeaderConfig.onUpdate` ← Fabric mounting. Red "There was a problem loading the project" screen in Sarry Dev, right after Save in Add Product (step 3). Seen by Mikkei 2026-11-03.

## Cause
Caused by my own change on 2026-11-02 (background saving + Add in steps):
1. Save started the background save and called `router.back()` at once.
2. The form hadn't redrawn with `saving` = true yet, so `usePreventRemove` was still on (on step 3 it's always on: Back there means "page 2").
3. The guard blocked the back, and the workaround (`savingRef`) sent the same back again from inside the guard.
Blocking a back and re-sending it inside `beforeRemove` isn't fully supported by native-stack on Android: the header config updated a screen that was already leaving, and it crashed.

## Fix
`ProductForm` goes back by itself after a successful save, in a `useEffect` on `saved`, i.e. after the redraw where the guard is already off (the same pattern Discard uses with `leaveAction`). `add.tsx` and `edit/[id].tsx` don't call `router.back()` anymore. `savingRef` is gone.
- Side risk from the crash: the product may be saved while its draft stays. "Start over" now keeps photos a product uses (`isPhotoInUse`).

⚠ Not tested on the phone yet.

## Lesson
Never navigate while `usePreventRemove` is on, even "just to pass through": turn the guard off, let the screen redraw, then go. Related, still open: [[The screen (tabs) was removed natively]] (seen before this change, so a different cause).

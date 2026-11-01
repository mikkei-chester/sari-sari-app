---
date: 2026-11-01
status: open
---
# The screen '(tabs)' was removed natively

## Error message
`The screen '(tabs)' was removed natively but didn't get removed from JS state. This can happen if the action was prevented in a 'beforeRemove' listener, which is not fully supported in native-stack.` From `useDismissedRouteError` inside expo-router's native stack, at `AppStack` in `src/app/_layout.tsx`. Seen once by Mikkei on 2026-11-01, between Home loads, while testing with 500 test products.

## Cause
Not known yet. The test products don't touch navigation, so removing them won't explain it. Two things to rule out: `usePreventRemove` in `sell.tsx` and `ProductForm.tsx` (the one in ProductForm is new, 2026-10-31), and `AppStack` swapping the whole Stack out for Counter Mode. Neither is proven.

Possible lead (2026-11-01, not proven): Mikkei "got out of the app" while searching. Back on Home closes the app, and that removes `(tabs)` natively, which would fit this message. Home now clears a search on back first (`BackHandler`). If it was the back button, leaving Home with no search may still log this.

## Fix
None yet. Needs the steps that bring it back: what was tapped just before it showed. It only writes to the console and the Error log; nothing about it touches sales or stock.

## Lesson
Don't guess a fix from one log line: get the steps first.

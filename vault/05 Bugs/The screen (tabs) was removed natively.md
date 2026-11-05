---
date: 2026-11-01
status: open
---
# The screen '(tabs)' was removed natively

## Error message
`The screen '(tabs)' was removed natively but didn't get removed from JS state. This can happen if the action was prevented in a 'beforeRemove' listener, which is not fully supported in native-stack.` From `useDismissedRouteError` inside expo-router's native stack, at `AppStack` in `src/app/_layout.tsx`. Seen once by Mikkei on 2026-11-01, between Home loads, while testing with 500 test products.

## Cause
Partly known. In `NativeStackView`, `onDismissed` asks JS to pop the screen Android removed, then this error fires if that screen is still in the JS list. `(tabs)` is the bottom screen, so it can't be popped: the message means Android removed the bottom of the stack.

- **Ruled out:** `usePreventRemove` in `sell.tsx` and `ProductForm.tsx`. Those would name `sell` or `add`, despite what the message suggests.
- **Likely, not proven:** the app being closed or sent away from Home. Mikkei got it around leaving the app during a search.

- **Seen again 2026-11-06** while testing the new wallet rows on GCash & load (same message, Home loaded fine after: "Speed: home 670 ms"). Mikkei doesn't know what he was doing at the time. The wallet screen files don't touch navigation, so it is most likely this same old bug.

## Fix
None yet. Back during a search now clears the search. Not hidden from the Error log until it's understood. Check: does it show on the real APK, and is the app normal when reopened? Nothing about it touches sales or stock.

## Lesson
Don't guess a fix from one log line: get the steps first.

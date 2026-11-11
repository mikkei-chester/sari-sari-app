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

### Code read 2026-11-10 (agent): where the message really comes from
- JS side: `node_modules/expo-router/build/react-navigation/native-stack/views/NativeStackView.native.js:297` — every screen in the root `<Stack>` gets an `onDismissed` handler; it pops and then `useDismissedRouteError` (same folder, `utils/useDismissedRouteError.js:46`) prints the message if the route is still in the state. `(tabs)` is route 0 of the root stack (`src/app/_layout.tsx:73`), so the pop does nothing and the message always follows.
- Native side (react-native-screens 4.26.2, `android/.../ScreenFragment.kt:318-330`): `onDismissed` is sent from the fragment's **`onDestroy`**, only when the screen view is no longer in its container (`container == null` or dismissed). So the meaning is: *Android destroyed the Home/tabs fragment while the JS screen still existed.*
- Every other native sender was checked and ruled out for the root screen: header back button (`ScreenStackHeaderConfig.kt:94`, Home has no header), form sheets (`bottomsheet/*`, not used), the custom-transition module (`ScreensModule.kt:132`, not used), native `popToRoot` (no callers), header search bar (`CustomSearchView.kt`, not used).
- Ruled out in our code: `usePreventRemove` (`sell.tsx:884`, `ProductForm.tsx:394`) only names `sell` / `add`; the Home `BackHandler` (`(tabs)/index.tsx:1010`) returns false when there is no search, which just lets Android move the app to the back; `router.navigate("/")` (learn.tsx:111, settings.tsx:687) pops to `(tabs)`, never past it; Counter Mode unmounts the whole `<Stack>` (`_layout.tsx:42`) and the JS screen with it, so the event has no listener; nothing calls `reset`, `dismissAll` or `popToTop`.
- `MainActivity.kt:52-64`: Back on Home sends the app to the back (Android 11 and below: `moveTaskToBack`; 12+: the system does it). The Activity is not finished, so a plain Back should not destroy fragments either.

**Most likely causes left (not proven):**
1. The Android Activity was **recreated** while the app was away (Home/Back during a search, then back in), e.g. Developer options → "Don't keep activities" on, or memory pressure. The fragments die with the old Activity, the JS tree survives, and the new Activity rebuilds the screens — which matches "Home loaded fine after".
2. A timing hole in react-native-screens itself when the screen view is re-attached (the `onDetachedFromWindow` comment in `ScreenContainer.kt:298-330` describes this kind of case).
Either way it is harmless: the JS state is right, nothing is sold or changed, and the next Home load is normal.

## Fix
None yet (2026-11-10: no code change, the cause isn't in our code as far as the code shows). Back during a search now clears the search. Not hidden from the Error log until it's understood. Nothing about it touches sales or stock.

**How to confirm on the phone (next time it shows):**
1. Phone Settings → Developer options → check **"Don't keep activities"**. If it is on, turn it off and see if the message stops. (This alone would explain it.)
2. Note what happened just before: did you leave the app (Home button, Back from Home, another app, the camera / share sheet) and come back? The Error log line's time vs. the last "Speed: home" line tells if it was right after coming back.
3. If it still shows with that setting off: `adb logcat` (read-only, only when Mikkei asks) filtered on `ScreenFragment|ActivityManager|MainActivity` around the time — a "Destroying activity" / "onDestroy" line for `MainActivity` right before confirms cause 1.
4. Check that it shows in the real APK too; if it does but the app is normal, hide only this exact message from the Error log (it is a dev-level warning from the library), not other `console.error`s.

## Lesson
Don't guess a fix from one log line: get the steps first. Reading the library showed the message means "Android destroyed the fragment", not "our code popped the screen" — that narrows what to watch for.

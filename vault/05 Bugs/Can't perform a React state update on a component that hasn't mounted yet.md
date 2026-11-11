---
date: 2026-10-27
status: open
---
# Can't perform a React state update on a component that hasn't mounted yet

## Error message
"ERROR Can't perform a React state update on a component that hasn't mounted yet. This indicates that you have a side-effect in your render function that asynchronously tries to update the component. Move this work to useEffect instead." Stack: `url.then` in `node_modules/expo-router/build/fork/useLinking.native.js:127` → `ExpoRoot.js:135`. Seen in Expo Go on 2026-10-27 while testing the UX audit fixes.

## Cause
Inside **expo-router** (57.0.29), not our code. At startup it asks the phone for the link that opened the app (a Promise). When the answer comes back, it updates its own state before its navigator is on the screen yet, and React warns. Only a development check (`warnAboutUpdateOnNotYetMountedFiberInDEV`), so it shouldn't show in the APK. Likely triggered by an Expo Go reload or opening the app from a notification.

### Code read 2026-11-10 (agent): the exact chain
- On Android `getInitialURL()` returns a **Promise** (`node_modules/expo-router/build/link/linking.js:71`; on iOS it's a plain string, so iOS never sees this).
- `fork/useLinking.native.js:117-147`: `getInitialState` chains `url.then(...)` (line 123) and inside it calls `onUnhandledLinking(path)` (line 127).
- `onUnhandledLinking` ends in `setLastUnhandledLink` — a `useState` in the NavigationContainer (`fork/NavigationContainer.js:43-65`), via `ExpoRoot.js:135`.
- `fork/useThenable.js:41-47`: the first render calls `promise.then(...)` **during render** to see if the state is ready at once. That is what wires the `url.then` callback up while the container is still rendering.
- React 19.2 renders in slices and may not have **committed** the NavigationContainer yet when the phone answers the "which link opened me?" question (a few ms). The state update then lands on a component that has rendered but not mounted → `warnAboutUpdateOnNotYetMountedFiberInDEV`. It is a race between our app's first render and the native answer, which is why it comes and goes.
- The warning is dev-only (`...InDEV`), and the update is harmless: the same state is set again once mounted, and the link (none, normally) is handled anyway.
- Async note for Mikkei: `url.then(cb)` means "run `cb` later, when the answer arrives". "Later" can be in the middle of React's first draw, which is the whole problem here.
- 57.0.30 exists now (checked 2026-11-10): its `useLinking.native.js`, `useThenable.js` and `NavigationContainer.js` are **identical** to 57.0.29 (only `useLinking.js` web, `createMemoryHistory`, `useLinkToPathProps`, `matchers` changed), so updating would not remove it.

## Fix
None yet, and none needed in our code (2026-11-10: no code change). Mikkei: it shows **when the app opens**, in red (React reports it with `console.error`, so Expo shows it red; still dev-only). 57.0.30 doesn't change the files involved (see above). Decision: ignore it; check that it's gone in a release APK (DEV checks are stripped there). Don't edit `node_modules` (the next install undoes it).

**How to confirm on the phone:** open the installed release / preview APK (not Sarry Dev, not Expo Go) a few times from the launcher and from a reminder tap: More → Error log must not have this line. If it ever shows in a release build, that is a different bug — note the stack.

## Lesson
Read the stack trace: if every line is in `node_modules`, the warning isn't from our code. A "DEV" warning in the stack = development only. A promise callback made during render can fire before React has finished the first draw.

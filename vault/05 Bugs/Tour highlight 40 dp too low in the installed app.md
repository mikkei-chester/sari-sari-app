---
status: fixed
date: 2026-10-24
---
# Tour highlight 40 dp too low in the installed app

## Error message
No error. In the 1.5.0 APK every tour stop lit the wrong spot: about 40 dp too low (the Alerts box sat on "See all", Scan was low), and list stops (search, money, products) were scrolled UNDER the fixed Sarry header.

## Cause
1. The tour added `StatusBar.currentHeight` to every measured box, to make up for Android counting from below the status bar. In the installed app (edge-to-edge) `measureInWindow` already counts the status bar, so it was added twice. (The earlier fix, [[Tour on the lock screen and boxes too high]], guessed in the other direction.)
2. List stops were scrolled to 16% of the screen height, which is behind the fixed header.

## Fix
- `src/components/Tour.tsx`: measure the tour's own dark cover with `measureInWindow` too, and subtract its position from the stop's. Same ruler for both → any offset the phone adds cancels out (Expo Go and the APK alike). No more status-bar guessing.
- Home registers its header as a tour target (`"header"`, not a stop); list stops scroll to just below it.

## Lesson
Don't guess platform offsets. Measure the two things you compare in the SAME coordinate system and subtract.

## Again (2026-10-24, Expo Go): now too HIGH
Measuring the cover didn't help: the tour was a **Modal**, and a Modal is a **separate window** on Android. `measureInWindow` measures inside each view's OWN window, so the cover (Modal window) and the stop (app window) still used different rulers, and Expo Go and the APK place that window differently.
**Real fix:** no Modal. The tour is now a full-screen layer drawn by `TourHost` in the root layout (like the opening animation), so the tour and the screen share one window. Home asks for it with `openTour(...)` (`src/tour.ts`); the phone's Back button skips it (`BackHandler`).
**Lesson:** a Modal is another window; don't compare its measurements with the screen's.

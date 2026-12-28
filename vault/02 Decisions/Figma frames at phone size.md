---
date: 2026-12-08
status: decided
---
# Figma frames at phone size

## Question
How do we make the Figma screens look like the real app on the phone, so layout problems show up in Figma before code?

## Options
1. Keep the 390 × 844 frames (an iPhone size) and eyeball the screenshots.
2. Frames at the phone's real size, 360 × 800 dp, and screens built only from components that copy the code's numbers.
3. Run the app in a browser (`npx expo start --web`) and capture the pages into Figma. Most exact, but expo-sqlite on the web needs extra setup, and the browser app would be empty.

## Decision
Option 2 (Mikkei, 2026-12-08). All phone frames are 360 × 800, so 1 Figma unit = 1 dp and a `makeStyles` number goes into
Figma unchanged. Colors, sizes, text and shadows come from the "Sarry Color" / "Sarry Size" variables and `Sarry/...`
styles; screens use the components on the "Sarry Components" page. Option 3 is parked: try it on one screen if
option 2 still drifts.

## Why
- Phone screenshots are 720 × 1600 px, which is 360 × 800 dp at 2× (assumed from the size; `adb shell wm density`
  would confirm). A 390-wide frame gave every screen 30 dp more room than the phone, so wraps and overflows were hidden.
- Copying numbers instead of tracing by eye: when a component doesn't match a screenshot, fixing the component fixes
  every screen that uses it.
- Details and page ids: [[Figma Design Lab]].

---
date: 2026-10-23
status: fixed
---
# Splash logo cut off on Android 12+

## Error message
No error. Mikkei's screenshot of 1.4.0 opening: the white "Sarry" logo on the green splash had its tag and the "y" cut off on both sides.

## Cause
Since Android 12, the system splash shows the image **inside a circle** (about the middle 2/3) and cuts off the rest. The new logo is wide; `splash-icon.png` had it 900 px wide on a 1024 px square, so the ends fell outside the circle.

## Fix
`assets/images/splash-icon.png` redrawn with the logo 560 px wide, centered: it fits inside the circle with room to spare. (Expo Go doesn't show our splash; visible after the next build.)

## Lesson
Splash and adaptive-icon images get masked by Android: keep the important part inside the middle ~60%.

---
date: 2026-11-18
status: fixed
---
# Hold menu invisible on the first hold

## Error message
`[Reanimated] Property "opacity" of AnimatedComponent(View) may be overwritten by a layout animation. Please wrap your component with an animated view and apply the layout animation on the wrapper.`
Seen on the phone: holding a product on Home, the card seems to disappear (screen dims, no menu). Holding again works.

## Cause
`HoldMenu.tsx` put two things on ONE `Animated.View`: the pop-in (`entering={popIn}`, which animates opacity 0 → 1) and our own `opacity: height > 0 ? 1 : 0` ("invisible until measured"). A layout animation owns its element's opacity, so on the first hold (height still 0) the animation could finish at our 0 and the menu stayed invisible over a dimmed screen. Tapping anywhere closed it; the next hold already knew the height, so it worked.

## Fix
Try 1 (2026-11-18): an outer plain `View` (position + invisible-until-measured) around an inner `Animated.View` with only the pop-in. The menu showed, but on the first hold it sat high on the screen: the animation started before the height was known, then the menu was moved.
Try 2 (same day): first hold = draw the menu once in a plain invisible `View` only to measure it; once the height is known, mount the `Animated.View` with `entering={popIn}` ALREADY at its final spot. NOT phone-tested yet.

## Lesson
Never set `opacity` (or `transform`) yourself on an element that has `entering` / `exiting`, and don't move it while it animates: measure first, then mount the animated view in its final place. Same rule as [[Holding a product card is slow]]'s tiles: one animation per element; wrap if you need two.

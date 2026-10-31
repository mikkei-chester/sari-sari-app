---
confidence: 1
---
# Reanimated Keyframe

## In my own words
A Keyframe describes what a view looks like at points of its entrance, from 0 to 100, and Reanimated moves between them. The built-in `ZoomIn` starts at size 0; a Keyframe lets me start at 92%.

## Smallest example
```ts
const popIn = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.92 }] },
  100: { opacity: 1, transform: [{ scale: 1 }] },
}).duration(160);

<Animated.View entering={popIn} />
```

## Where I used it
`src/motion.ts`: popups, the receipt ✓, the hold menu, Sarry's pop on a fully paid bayad.

## Gotchas
- A property in the last frame must also be in frame 0, or Reanimated complains.
- Put it on a wrapper `Animated.View`, not on something that also shrinks when pressed.

Links: [[Impeccable and Emil as read-only checklists for the app]]

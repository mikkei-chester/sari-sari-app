---
status: fixed
date: 2026-10-29
---
# Shopping list rows overlap after a swipe

## Error message
No error. On the Shopping list, swiping a row (Bought / Delete) made it cover the bottom of the row above (Egg's price line cut off), and the green / red button stuck out under the row.

## Cause
1. The 8 px gap between rows was `marginBottom` on the row INSIDE `SwipeRow`, so the swipe area (and its button) was 8 px taller than the card.
2. Each row had a Reanimated `layout={LinearTransition}` inside a `FlatList`. FlatList places rows itself; the layout animation fought it and left rows at old positions (on top of each other) after ticking / swiping.

## Fix
`app/shopping-list.tsx`: the gap is on the outer `Animated.View` (`styles.rowGap`), and `LinearTransition` was removed (rows keep the fade-in). Ticked rows now jump to their place instead of sliding.

## Lesson
Margins between swipe rows go OUTSIDE the swipeable. Don't put `layout` animations on FlatList rows.

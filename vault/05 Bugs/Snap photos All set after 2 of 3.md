---
status: fixed
date: 2026-11-13
feature: Snap
---
# Snap photos All set after 2 of 3

## Error message
No error. Add Item → Snap photos: the camera said "All set" after only 2 photos (3 are needed).

## Cause
`SnapCapture` worked out the goal from `props.startCount` (the item's photo count). The card adds each photo at once, so `startCount` went up while the camera was open: every new photo was counted twice (once in `taken`, once in `startCount`). After 2 photos: 2 taken, goal shrank to 1 → done.

## Fix
`firstCount`: the photo count is copied into state when the camera opens and stays fixed until it closes. The goal and "Photo N of 3" use it.

## Lesson
A prop that the screen changes because of what THIS component did can't be the starting point of a count. Copy it once when the component opens.

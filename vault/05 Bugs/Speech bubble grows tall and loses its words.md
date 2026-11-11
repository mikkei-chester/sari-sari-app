---
date: 2026-10-27
status: fixed
---
# Speech bubble grows tall and loses its words

## Error message
No error. On the phone the empty Best-sellers bubble (Report, `EmptyState`) was huge, ran off the bottom of the screen and showed no words (Mikkei's screenshot, 2026-10-27).

## Cause
Right after the "draw everything inside the box" change, the outline drawing (`Svg`) was the same size as the bubble and only `position: absolute` kept it out of the layout. On the phone it still counted toward the bubble's size, so every `onLayout` → new size → bigger drawing → bigger bubble, again and again. The words were pushed far below.

## Fix
`src/components/SpeechBubble.tsx`: the `Svg` sits inside `<View style={StyleSheet.absoluteFill}>` (a layer that never takes part in layout), and `onLayout` only saves the size when it really changed (> 0.5 px). The inner words' `flexGrow` is gone; Home's greeting centers its words itself.

## Lesson
A view that measures itself (`onLayout`) and then draws something its own size can feed back into its own size. Put that drawing in an `absoluteFill` layer and only update state when the number really changed.

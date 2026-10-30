---
status: fixed
---
# Manus art squashed to fit a wide canvas

## Error message
None. Mikkei: "This shit's compressed." The street's houses looked squat and the sign's letters were stretched wide.

## Cause
The prompt asked for a 3200 x 440 canvas. Manus drew at a normal shape, then squeezed the picture to fit, so the street came back at half its height. The flag strip and sachets were squeezed the same way. It wasn't file compression.

## Fix
`scripts/make-website-art.py` stretches them back (street x2 tall, flags x1.7 tall, sachets x1.35 wide), sharpens them, and paints a crisp new store sign. The website shows the street at its true shape, so its height follows the screen's width.

## Lesson
Image tools usually don't draw well on very wide or very tall canvases. Ask for a normal shape and cut it down afterward. When a picture looks wrong, compare its proportions before blaming the file's quality. See [[Sarry-style assets prompt]].

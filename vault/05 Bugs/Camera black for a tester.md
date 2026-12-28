---
date: 2026-12-28
status: open
---
# Camera black for a tester

## Error message
None. In a commenter's screenshot (2026-12-23) the Scan to Sell camera is all black, but the corners and buttons show.

## Cause
Not known. We have no phone model, and don't know if barcodes still scanned. The old bug
[[Camera is a black box but still scans]] was our own layout; this is another camera.

## What 1.11 does (not a proven fix)
- No picture after 8 seconds: "The camera isn't showing a picture." + Try again, which also draws it the other way (`compatible`, a TextureView).
- The green line under the camera → "Camera is black?" switch, for a phone where the camera runs but the picture stays black.
- Camera problems now go in the error log.

## Lesson
The error log only keeps lines that start with "Couldn't". A new message must start that way.

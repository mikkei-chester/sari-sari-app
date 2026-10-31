---
status: fixed
---
# Page nudges when Sarry's line wraps longer

## Error message
None. Mikkei: it "nudges when the first photo shows up" in the feature demo.

## Cause
Sarry's lines have different lengths. The first screen of a walk-through wraps to more lines, so her bubble grew 23 px on a laptop (up to 50 px on phones) and moved what was around it.

## Fix
`reserveGuideHeight()` in `website/site.js` measures every line on a hidden copy and keeps the bubble tall enough for the longest, again on resize and once the font loads.

## Lesson
When text changes inside a layout, measure the box at every state, not just the first. Reserve room for the longest text.

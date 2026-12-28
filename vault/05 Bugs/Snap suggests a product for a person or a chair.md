---
date: 2026-12-08
status: fixed
---
# Snap suggests a product for a person or a chair

## Error message
No error. Mikkei: Snap pointed at a friend with a chair asked "Is this <item>?" with 3 guesses. It asked, never sold, with no pattern in when.

## Cause
The model always finds a "closest" item, even for a face or a chair. Snap already knew better: `findTopSnapProducts` sets `result.nothing = true` (and `sure = false`) when the view is more like the "Not an item" photos. But `SnapChoices` and `SnapResults` only read `result.sure`, so "not sure" showed "Is this X?" with guesses even when Snap had decided nothing was there.

## Fix
2026-12-08 (⚠ not phone-tested): both cards check `result.nothing` first and show "No item seen" + "Hold the item inside the box, close to the camera." + "Try again", no guesses. Covers Sell, Find (`/scan`) and Counter Mode. "Try again" doesn't count against an item's trust (that only happens when Snap was sure). Still needs 2+ "Not an item" photos to work: add a person, the chair and the room behind the counter (up to 8).

## Lesson
When the logic already sets a flag, check that the screen reads it. Related: [[Snap sells things it shouldn't without Not an item photos]], [[Snap that calibrates itself]].

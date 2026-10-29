---
date: 2026-10-29
status: fixed
---
# Home jumps to the top after a chip

## Error message
No error. Tapping Low stock, then All, scrolled Home back to the very top (Mikkei: "kinda pisses me off").

## Cause
1. A chip with few products (Low stock (0)) made the list shorter than the place you were scrolled to. A list can't stay scrolled past its end, so Android pulled the page back up, and All didn't bring you back down.
2. Loose / No barcode switch to the 2-column grid. FlatList can't change `numColumns` on the fly, so Home gives it a new `key` = a brand-new list, and a new list starts at offset 0.

## Fix
- The list's content gets `minHeight: chipTop + listHeight` (the chip row's place + one screen), so it is never too short to stay where you were.
- `pickChip` remembers where to be (`scrollAfterChip`: the same offset, or the list start when tapped in the sticky bar), and a `useEffect` scrolls there one frame after the new list is drawn (`requestAnimationFrame`).

## Lesson
Changing what a list shows can move the scroll by itself: a shorter list clamps the offset, a new `key` resets it. Keep room below and put the scroll back after the change.

Links: [[Home polish 2026-10-29]]

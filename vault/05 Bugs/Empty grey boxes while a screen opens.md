---
date: 2026-12-19
status: fixed
---
# Empty grey boxes while a screen opens

## Error message
No error. Switching tabs, or opening Transactions and Sales records, showed hollow grey boxes for a moment, like a skeleton loader or a half-drawn page.

## Cause
Seen in a screen recording, frame by frame. Cards used Android's `elevation` shadow. Android draws it apart from the card, so while a card faded in or out (`listFade`, the tabs' "shift" animation) its shadow stayed at full strength: an empty box.

## Fix
- `cardShadow` in `src/theme.ts` is now `boxShadow`, which is painted with the card and fades with it. One change, every card.
- Tabs switch at once (`animation: "none"`). The fade also showed two pages on top of each other.

Recorded again on Sarry Dev: no boxes. Checked light and dark.

## Lesson
Never fade something that has `elevation`. A wide blur shows a square edge inside `SwipeRow` (it cuts the sides), so the blur stays at 4. `boxShadow` needs Android 9 or newer; older phones show no shadow.

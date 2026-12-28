---
date: 2026-12-19
status: fixed
---
# Receipt pushed Done off the screen

## Error message
No error. At Extra large, Share and Done went off the bottom once Sukli showed, and the card jumped up, so a tap meant for GCash hit ₱20 (B20, B21 in [[Sarry Audit 2026-12-19]]).

## Cause
The buttons were inside the ScrollView, and the content was centered, so it moved each time its height changed.

## Fix
`ReceiptModal.tsx`: the buttons sit under the ScrollView, always in view; the receipt starts at the top. See [[Receipt buttons stay at the bottom]].

Checked on Sarry Dev: Extra large in light and Normal in dark, with Sukli, GCash and the keyboard open. The card doesn't move.

## Lesson
Centered content moves when it grows. Where people tap quickly, pin it.

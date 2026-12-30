---
date: 2026-11-03
status: fixed
---
# Fast Sell tile stuck lower than its row

## Error message
No error. Phone screenshot 2026-11-03: on Home, the Fast Sell tile sat about 25 px lower than Add item / Utang, and Low stock overlapped it.

## Cause
Each Home tile slid in with `FadeInDown` (Reanimated), which starts a view 25 px lower. The first tile's slide stopped partway and kept the offset (likely the list header redrawing in the middle of the animation). Not reproduced on purpose.

## Fix
Home's tiles are `still` now (no slide-in), like the More sheet's tiles. Product cards keep their one-time fade.

⚠ Not tested on the phone yet.

## Lesson
An entering animation that moves a view can leave it in the wrong place if it's cut off. On things seen many times a day, skip it.

## Again on 2026-12-30: a product card
The first inventory card (GameBoy) sat 25 px low and the next row covered its stock line. Cause: product cards still used `FadeInDown`. Fix: `FadeIn` (no movement). Seen fixed on Sarry Dev.

## Not this bug
The grey gear on the money card in the same screenshot isn't in Sarry's code: it's Expo Go's own floating button (not in the APK).

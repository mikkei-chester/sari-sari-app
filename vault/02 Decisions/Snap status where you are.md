---
date: 2026-11-05
---
# Snap status where you are

## Question
Mikkei: how does the user know an item is known / learned by Snap, and that automatic scanning (hands-free, selling by itself) is on? Before: one small line inside the product's Snap photos sheet (and it said "sells it without asking" even when that couldn't happen), and nothing on the camera.

## Options
- **Where you are:** chips on the Scan camera, a status line on the product, a hint in Snap's choices, a moment when an item is learned.
- **One Snap panel:** a strip under the camera opening one Snap sheet with every item's progress and the switches.

## Decision
Where you are (Mikkei's pick):
- **Scan to sell camera:** two chips at the top: "Snap is looking" / "Snap: tap to look" (hands-free) and "Sells items it knows" / "Asks first" (the switch AND a Not an item photo). Tap → `SnapModeSheet`: what it means in plain words + the two switches (same settings as Settings → Scanning).
- **Product:** "Snap knows it ✓" (green) / "Snap learning ●●○" under the price and on the Snap photos tile (only with Snap photos).
- **Snap's choices:** "●●○ 1 more right pick and Snap knows Kopiko"; a known item without a Not an item photo: "Add a Not an item photo so it can sell it by itself".
- **The moment:** the 3rd right pick → "Snap learned Kopiko ✓ Next time it can sell it by itself." in the message pill (`recordSnapPick` now gives back true then).
- The Snap photos card's line no longer promises "sells without asking" when it can't.
Not in Counter Mode yet (helpers there don't change Snap settings).

## Why
People look at the camera and the product, not at Settings. Saying it where they already are is enough; a separate panel would be one more place to learn.

**Changed 2026-12-19 (Mikkei):** no more ●●○ here. [[Train Snap]] uses dots for sides proven, so right picks are now words: "Snap: 1 of 3 right picks", "1 more right pick and Snap knows Kopiko."

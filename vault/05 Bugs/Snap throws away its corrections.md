---
date: 2026-12-19
status: fixed
---
# Snap throws away its corrections

## Error message
No error. Found by reading the code, not seen on the phone.

## Cause
- You tap guess 2 or 3: the photo is saved, but the trust check leaves out learned photos that look more like another item. A photo Snap got wrong usually does.
- The right item isn't one of the 3 guesses: "None of these" closes the card and nothing is learned.

## Fix
A card after the sale (Mikkei's OK, 2026-12-19): the picture + "Teach Snap this is Egg?" (`useTeachSnap`, `TeachSnapCard`). Shows after guess 2 or 3 is sold, or after "None of these" and then one product sold with Pick (within 2 minutes, nothing sold in between).
- Teach saves it like a photo the owner took, so the trust check never drops it. Up to 10 own photos that way.
- Not for blurry snaps or "No item seen". Undo on that sale removes the photo.
- The card goes away with the next sale.

Whether Snap then names the item right: not tested yet, needs real items.

## Lesson
Two safe rules together can block the thing you want. Follow one photo all the way through.

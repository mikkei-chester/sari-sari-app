---
date: 2026-12-19
status: fixed
---
# Camera kept scanning behind the receipt

## Error message
No error. Found in the code (B2 in [[Sarry Audit 2026-12-19]]): with a receipt or sheet open, an item in view could be sold without anyone seeing it.

## Cause
`paused` on the camera only knew about the product picker.

## Fix
`sell.tsx` and `CounterMode.tsx`: also paused while the receipt, the Snap switches, the utang picker (Sell) or Sukli (Counter Mode) is open. Same for the Expo Go camera.

Sarry Dev: the camera comes back after the receipt and sheets close. Still to check by hand: a barcode held in front while the receipt is open sells nothing, and Counter Mode (needs a PIN).

## Lesson
A new sheet over a camera must also pause the camera.

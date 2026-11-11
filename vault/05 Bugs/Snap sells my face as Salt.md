---
date: 2026-10-29
status: fixed
---
# Snap sells my face as Salt

## Error message
No error: hands-free Snap sold 1 × Salt while only Mikkei's face was in front of the camera. Readout: `very clear at once: Salt 0.81 · Egg 0.19 · nothing 0.60`.

## Cause
- A face scoring 0.81 as Salt (higher than any real item) = one of Salt's photos was a face. Most likely a **learned** photo: an earlier wrong snap was picked as Salt, and Snap saved it. Learned photos were invisible (the accuracy test's "Salt photo 6" was one).
- "Very clear at once" let ONE frame sell.
- The "Not an item" photos (step 1 of [[Snap that calibrates itself]]) worked (0.60) but can't beat a poisoned product photo.

## Fix
- Learned photos are shown on the product screen (tap to remove) + Forget learned photos.
- `learnFromSnap` only learns from a sharp snap where the picked product beats "Not an item" by `tuning.nothingLead` (was `NOTHING_LEAD`).
- No "very clear at once": hands-free always waits for still pictures that agree.
- **Ask mode by default**: new setting `snap_sells_itself` (off): hands-free and the Snap button show the 3 choices, nothing sells without a tap.
Tested by Mikkei 2026-10-29: fixed, and it learns from picking the real products.

## Lesson
When a model is sure about something absurd, check the reference data before the thresholds. Anything a system learns by itself must be visible and removable. A wrong automatic action costs more than one extra tap.

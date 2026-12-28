---
date: 2026-12-20
status: on trial (Sarry Dev)
---
# Outline around the item - MagicTouch tested

## Question
Can Train Snap's green line follow the item's own shape, not just the box? Which model, and what does it cost?

## Options
- A simple rule (what differs from the edge color): failed on 2026-12-19, see [[Train Snap]].
- U2-Netp (4.6 MB, finds the main object by itself): failed, it caught only bits of the wallet, and needs converting.
- MagicTouch, the older 6.2 MB version (Google MediaPipe; give it a point, we give the middle of the box). Runs in the fast-tflite we already have: only standard parts, no new library.
- MagicTouch's newer version: about 30 MB, too big.

## What the test showed (Sarry Dev, Infinix X6728, 2026-12-20)
- Followed the wallet well in all 3 real Snap photos. The dark shelf with no item gave a messy outline.
- "Unsure" part of the picture: 1-10% on the wallet, 22-25% on the shelf. So it may be possible to notice a bad outline and keep the box. Only 4 photos: a hint, not proof.
- Time for one picture: about 0.5 s on the normal processor, 0.23 s on the graphics chip (which takes about 1.2 s to load the first time). Getting the picture ready took another 0.5 s in this development build; it should be faster in a store build, not measured.
- Memory: about 90 MB more (normal processor), 130 MB (graphics chip).
- App size: about 6 MB more.
- Moving the point 12% off the middle gave nearly the same outline, except once (wallet open: 57% the same).
- Not tested: real store items, sachets, see-through bottles, items held in a hand, other phones.

## Decision
Build it first, as a trial in Train Snap on Sarry Dev (Mikkei left the choice to Claude, 2026-12-20). Playing with real items is then the test itself. Train Snap only, after Snap's answer, never on a selling screen.

Before a store build, decide: keep it (about 6 MB in the app) or take it out. Also check the license of this exact file.

To take it out: delete `src/outline.ts`, `src/outlineShape.ts`, `assets/models/outline.tflite`, and the `outline` lines in `train-snap.tsx` and `LiveScanner.tsx`.

## Checked after building (Sarry Dev)
- The 3 saved wallet photos were outlined, and the shelf kept the box. They were fed in by test code (now removed), not shown to the camera.
- The outline comes about 1.5 s after the answer in this development build. Next during that time works.
- Memory: about 30 to 60 MB more stays in use after leaving Train Snap. Six rounds showed no clear leak; memory also creeps up with the outline off.

## How it works
- Input 512 × 512, 4 numbers per pixel: red, green, blue (0 to 1), and a small dot (radius 3) = 1 in the middle. Output: 0 to 1 for each pixel, above 0.5 = the item.
- Shrink the picture smoothly: picking the nearest pixel changed one outline (65% → 59% of the picture).
- The answer shows first, with the box; the outline appears when it's ready. Too unsure = keep the box.
- File: `https://storage.googleapis.com/mediapipe-models/interactive_segmenter/magic_touch/float32/1/magic_touch.tflite`. Google's page lists Apache 2.0; check the license of this older file before shipping it.

Related: [[Snap model - MediaPipe embedder with fast-tflite]], [[Train Snap]]

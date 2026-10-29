---
status: doing
---
# Snap speed and accuracy

Mikkei's friend (2026-10-29): Snap's speed and accuracy need work. Plan agreed: measure first, then the cheap wins; the big change (model on the camera thread) only if the numbers say so.

## Batch 1 (built 2026-10-29, ⚠ not tested)
- **Speed numbers** in the Sarry Dev readout: `hand-off · prep · model · compare ms` (`timesNote()` in snap.ts; `LiveFrame.sentAt` from the camera thread). A tap shows its total too.
- **"Hold it here" box** on the live camera (`SNAP_BOX` 0.65 of the frame's short side, drawn by `LiveScanner`, text "Hold the item inside the box"). Live frames: ONE crop (the box) instead of 3 → about 3× less model work. Barcodes still read anywhere.
- **Cheap "still?" check**: a 16 × 16 grey thumbnail of the box (`thumbOf`, `thumbChange`, `THUMB_STILL` 8); the model only runs on still frames (`HandsFreeSnap.lookAtFrame`). Readout "moving (N)" to tune it.
- Never one picture alone: hands-free needs 2 still pictures that agree.
- **Average look on by default** (`DEFAULT_TUNING.mixAverage` true): Mikkei's accuracy test 26/30 with it, 25/30 without.
- Photos (expo-camera path, `embedCamera`) keep the 3 crops.

## Batch 2 (later, from the numbers)
- Photo coach + auto-calibrate ([[Snap that calibrates itself]] step 3).
- Model on the camera's own thread (fast-tflite `runSync` in the worklet) only if hand-off / prep is the slow part.

## Done when
- [x] Batch 1 built
- [ ] Batch 1 tested: readout numbers sent, box lines up with what Snap sees, faster hands-free
- [ ] Retake 2–3 Snap photos per item inside the box

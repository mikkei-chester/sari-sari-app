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

## Reality check (2026-10-29, told Mikkei)
Fast (~0.3–0.5 s) yes; instant + always right while waving the item: no (motion blur, look-alikes). Stores that recognize loose items use a fixed camera + spot + suggestions. Biggest win without code: phone on a stand over a plain "Snap spot" mat. Later (v3): a model trained on the store's own learned photos.

## Batch 2 (built 2026-10-29, ⚠ not tested, no new build needed)
- **Model on the camera's thread**: `LiveScanner` loads the model (`loadSnapModel`), a second resizer shrinks to `BOX_RESIZE` (345), the worklet cuts the middle `MODEL_SIZE` (224) = the box, `model.runSync` there; only the 1024 numbers + the box pixels go to the app (`deliverEmbedded`). Nitro registers HybridObjects with react-native-worklets, so the model can be used in the worklet. Falls back to the older way (`modelFailed`) on any error, or for turned / mirrored frames. Frames every 80 ms (was 250).
- **Motion-tolerant hands-free** (`decideLive`): no stillness needed; blurry frames skipped; registers when `AGREE` 3 of the last `WINDOW` 4 sharp, sure frames show the same item; after that, the same item needs `AWAY_TO_REARM` 3 frames without it first (take it out and back in for a second one). The thumbnail still-check from batch 1 is gone.
- Readout says "camera thread" or "app thread".

## Later
- Photo coach + auto-calibrate ([[Snap that calibrates itself]] step 3).
- A "Snap spot" (phone stand) mode, if Mikkei likes the stand test.

## Done when
- [x] Batch 1 built
- [x] Batch 1 tested: readout numbers sent, box lines up with what Snap sees, faster hands-free (tested 2026-11-12)
- [x] Batch 2 built
- [x] Batch 2 tested: readout says "camera thread", moving items register (tested 2026-11-12)
- [ ] Retake 2–3 Snap photos per item inside the box

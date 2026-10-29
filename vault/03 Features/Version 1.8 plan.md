---
status: doing
version: 1.7.0
---
# Version 1.8 plan

> 2026-10-29: everything built here ships as **1.7.0** on Sun 2026-11-01 (1.7.0 was never built). The next version after that is 1.8. See [[Release 1.7.0]].

Mikkei's goals (2026-10-28), after [[Release 1.7.0]]: a faster More sheet, performance ready for real testing, Snap that feels like a barcode scanner, tidier visuals.

## 1. More sheet closes at once
- Cause (checked): `Sheet` has no closing animation; the wait is **Home redrawing everything** (money card, tiles, Sarry, product grid) because `moreOpen` lives in Home's 2,900-line component.
- Fix: move the More sheet + its open/closed state into its own small component (`MoreOpsSheet`), so opening/closing redraws only the sheet. Same idea for the other Home sheets if needed.

## 2. Performance for real testing
- **Measure first, in a real build**: development mode (Expo Go / Sarry Dev) is several times slower than the APK. Numbers come from the installed 1.7.0.
- Dev-only "Add 500 test products" button (Sarry Dev, a throwaway database copy) to test with a real-size store.
- Home: split the big header into `memo` parts so a sale / sheet / toast doesn't redraw it all; check the product grid (`getItemLayout`, `windowSize`).
- Database: indexes on `sales(sold_at)`, `sales(product_id)`, `utang_entries(customer_id)` if missing (reports + Home totals read them often).
- A small **speed log** in Sarry Dev (how long Home load, a sale, a Snap took).

## 3. Snap like a barcode scanner
Where the ~0.5–1 s goes today: a full-size camera picture → resized twice → JPEG read in JavaScript → model (~4 ms) → database read of every Snap photo → compare.
- **Phase 1, instant tap (no new build):** smaller, faster picture (`takePictureAsync` low quality, no processing); one resize instead of two; the model warmed up when the camera opens; Snap numbers kept in memory (no database read per snap). Top 3 as **big buttons right under the camera** (not a sheet): one tap sells. Goal: under ~0.3 s from tap to choices.
- **Phase 2, live (if Phase 1 isn't enough):** the camera reads frames continuously (`react-native-vision-camera` + frame processor + fast-tflite), the 3 choices update while you point; when one product stays clearly first for ~0.5 s it locks like a barcode (green frame, beep). Needs a new native library + new dev build, replaces expo-camera on the selling screens. Research first.
- **Ideas that make it better ("genius" list):**
  - **Learns from every sale:** when you tap the right product, that snap is saved as another reference photo (up to ~10 per product, oldest replaced). The more you sell, the better it recognizes.
  - **Only loose / no-barcode items compete** (fewer look-alikes).
  - **Tie-breaker from habits:** if two items score close, the one sold more at this hour wins (pandesal in the morning).
  - **A Snap spot:** always snap on the same counter mat / tray under the same light: much steadier scores.
  - **Auto-sell when very sure** (with Undo), as an option in Settings, off by default.

## 4. Tidier visuals
- Design **review** of the busiest screens, screenshot by screenshot (sarry-design review mode): Home, Scan to sell, Counter Mode, product screen, receipt. One problem / fix table per screen, then polish after Mikkei's OK.
- Known already: the Counter Mode camera's top buttons sit on the frame corners; long hint texts; English-only words like the sheet's "Close" button.

## More ideas for 1.8 (Mikkei picks)
- **Error log for testers** (offline): errors saved in the app, More → Send error log (share), so a problem during real testing isn't lost. See [[Crash reporting]].
- Amount chips (₱5–₱50) in the Snap choices for loose items.
- Send the QR **with the amount** in chat (Pay online).
- Maya test of the amount QR.
- Report: Sarry's line says "today" on the 7 / 30 days view.

## Mikkei's picks (2026-10-28)
- Snap: Phase 1 + **learns from every sale** + **habit tie-breaker** + **auto-sell when very sure** (Settings, off by default) + **research live Snap** (Phase 2).
- Extras: **error log for testers**, **amount QR in chat**, **Report "today" fix**. (Not now: amount chips in Snap.)

## Built 2026-10-28 (Mikkei away, ⚠ NONE tested on the phone)
- [x] 1. More sheet keeps its own open/closed state (`MoreOpsSheet` in Home) → Close redraws only the sheet. `Sheet`'s Close word from en.ts (`common.close`).
- [x] 2 (part). Database **indexes** (sales sold_at + product_id, utang entries / payments customer_id, snap_photos product_id).
- [x] 3 Phase 1. Picture: quality 0.4, no shutter sound, size passed from the camera (one resize, not two); `prepareSnap` (model warm-up + numbers in memory) when a camera screen opens; **3 big tiles under the camera** (`SnapChoices`) in Scan to sell + Counter Mode (the Scan screen keeps the Open sheet).
- [x] **Learns from every sale**: tapping a choice saves the snap (224 px) as a learned photo (DB v17 `snap_photos.learned`), max 7 per product (oldest goes); not from auto-sells. Product screen: "Snap also learned from N sales".
- [x] **Habit tie-breaker**: + up to 0.04 for products sold around this hour (±1 h, last 30 days; `getSalesAroundThisHour`).
- [x] **Auto-sell when very sure**: Settings → Scanning → "Snap sells by itself when sure" (`snap_auto_sell`, off by default): best ≥ 0.5 and ≥ 0.2 ahead of number 2.
- [x] Report: Sarry's line on 7 / 30 days no longer says "today".
- [x] Pay online → Send QR in chat sends a PNG of the QR **with the amount** (hidden `QRCode` → `toDataURL` → cache file).
- [x] **Error log** (`src/errorLog.ts`, More → Error log): crashes, console.error, every "Couldn't..." line → `error-log.json` (newest 200); Share as text, Clear.
- [x] **Hands-free Snap** (Option A, Mikkei: "your call", 2026-10-28): the scanner takes a small silent picture every ~1 s when no barcode is in view (`onAutoPicture`); `HandsFreeSnap.look()` in snap.ts: changed-then-still (2 pictures ≥ 0.9 alike), the empty counter is learned as the background, one per item (waits until the picture changes, < 0.85). Clear match → added right away (Undo); sure but close → the 3 tiles; weak → ignored. Settings → Scanning → **Hands-free Snap** (on by default; the old switch is now "Snap button sells by itself when sure"). Thresholds are first guesses.
- [x] Screenshots review (2026-10-28): Sarry grows with a tall bubble (`useSarrySize`, Home + tips); Catalogue tip gets side room; scanner frame fits the camera, buttons in a right column, hint moved under the camera.
- [x] 2a. Speed log + 500 test products (2026-10-29, More → Speed test, ⚠ not tested)
- [ ] 2b. Measure on the real APK (Sunday 2026-11-01), then Home header split only if Home is slow
- [x] Tuning pack (2026-10-28, after Mikkei: "some items wouldn't register at all", "the stutter is kinda annoying"): camera pictures keep only the middle 65% (`CAMERA_ZOOM`, like close-up Snap photos); a low-scoring item is never taken for the empty counter (`BACKGROUND_MAX` 0.2); hands-free every 2 s; live readout under the camera in Sarry Dev (`look().note`: moving / empty counter / not sure / clear + scores); **accuracy test** in Snap test (leave-one-out: N of M photos right + the mix-ups). ⚠ not tested.
- [x] 3 Phase 2 research (2026-10-28): **VisionCamera 5.2.3** (Aug 2026) is built on Nitro (we have `react-native-nitro-modules`) + `react-native-nitro-image`. Frame processors: `react-native-vision-camera-worklets` on **`react-native-worklets`** (we have 0.10.1 for Reanimated). `useFrameOutput` + `onFrame` worklet, `frame.dispose()`. **`react-native-vision-camera-resizer`**: GPU (Vulkan) resize to 224×224 RGB, `getPixelBuffer()` → the model input. Barcodes: `react-native-vision-camera-barcode-scanner` (ML Kit). fast-tflite's README shows `runSync` inside a VisionCamera worklet. Unknown until built: RN 0.86 / SDK 57 compatibility, Expo config plugin, APK size (guess +5–10 MB). No pictures are taken → no stutter.
- [x] Accuracy pack (2026-10-28, Mikkei's idea "compare the values, keep the best, tune it"): **sharpness check** (variance of the Laplacian on the 224 px picture, `SHARP_MIN` 30, blurry = skipped); **3 crops** per camera picture (`CAMERA_CROPS` 50/65/80%, `embedCamera`: one 448 px shrink, then the crops), best crop counts; **votes**: the still pictures in a row (up to 3) are averaged; picture quality 0.5 (hands-free) / 0.6 (button); **Calibrate** in Snap test: leave-one-out gives each photo's right vs best-wrong score → the sure line (+1 right / −3 wrong above it), the clear lead (bigger than any wrong lead), saved as setting `snap_tuning` (`SnapTuning`, `loadSnapTuning` in `prepareSnap`); **average look** (centroid) scoring measured side by side and used when it scores better. ⚠ not tested.
- [x] Front camera on every scanner (flip in `BarcodeScanner`, remembered as `scanner_facing`). ⚠ not tested.
- [x] Speed (Mikkei: "kinda slow... should be instantaneous"): `pictureSize` = the smallest camera size with a 720 px short side (looked up once per camera, `smallPictureSize`); hands-free every 1.5 s; a **very clear first picture** (clear line + 0.1 and lead + 0.1) is registered at once, only unsure ones wait for a second picture. Honest limit: ~1 s hands-free; truly instant = Phase 2. ⚠ not tested.
- [x] Photos for Snap in **Add and Edit Product** (`SnapPhotosCard`, shared with the product screen; Add keeps them pending and saves them after `addProduct`). ⚠ not tested.
- [x] 3 Phase 2 built (2026-10-28, ⚠ NOT TESTED, needs a new Sarry Dev build): installed `react-native-vision-camera` 5.2.3, `react-native-nitro-image`, `react-native-vision-camera-worklets`, `-resizer`, `-barcode-scanner` (no Expo plugin needed; camera permission comes from expo-camera's). `src/components/LiveScanner.tsx`: `<Camera>` with a frame output (yuv, preview-sized, physically rotated upright) + ML Kit barcode output; the `onFrame` worklet sends a GPU-resized 448×448 RGB copy via `scheduleOnRN` when hands-free is due (every 250 ms, not within 1.5 s of a barcode) or the Snap pill was tapped; `busy` synchronizable = no pile-up. snap.ts: `LiveFrame`, `embedLiveFrame` (upright + un-mirror in JS as a fallback, 3 bilinear crops, no JPEG), `findTopForLook`, `HandsFreeSnap.lookAt`, `jpegFromPixels` (learning, with a Buffer stand-in for jpeg-js). Scan to sell + Counter Mode use it (loaded with `require` only outside Expo Go; Expo Go keeps BarcodeScanner); the camera stays on while resting (`paused`, ✓ drawn on top) so the next scan is instant. `src/cameraFacing.ts` = the shared front/back choice. Tested on the computer: crop + rotate helpers.
- [x] Phone test of the live camera (2026-10-29, local Sarry Dev build): works. Fixed on the way: camera errors, hands-free stuck on 1 frame, tap registers a sure match (on by default), empty counter as Egg / repeat after Undo, ask before leaving Scan to sell. Accuracy still needs more Snap photos.
- [x] Tested by Mikkei 2026-10-29: More sheet, Report "today" line, Error log, front camera, amount QR (receipt, Bayad, chat), Counter Mode Exit.
- [ ] Snap accuracy test (2026-10-29): 25 of 30 right (83%), with average look 26/30 (87%). Mix-ups: Egg ↔ Salt (low scores, ~0.2), Flour → Salt 0.49, Hard Crackers → Flour 0.47. Calibrate suggests sure 0.45 / clear 0.55 / lead 0.12. **Problem:** face, hand or an empty counter get sold as a product.
- [ ] 4. Visual review (needs screenshots)

## Order (proposal)
1 → 2 (measure) → 3 Phase 1 → 4 (review) → 3 Phase 2 only if needed.

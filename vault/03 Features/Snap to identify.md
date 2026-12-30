---
status: doing
version: 1.7
---
# Snap to identify

> **2026-12-28: built and shipped.** Snap works in the installed app (1.8 to 1.10); 1.11 makes it
> always ask before selling. The plan below is how it started. Current behaviour: [[Sarry Features]].

## What it does (one sentence)
Point the camera at an item that has no barcode (pandesal, loose candy, a homemade item) and Sarry shows the **3 closest products** from its own photos; the owner taps the right one. It **never sells by itself**.

## Why
Loose / no-barcode items are the slowest to sell (search or scroll). Printable labels (see [[Printable labels for no-barcode items]]) fix items that can carry a sticker; this is for the ones that can't.

## How it would work (Mikkei's rules, 2026-10-26)
- Each product gets **3–5 reference photos** (taken in the store, like the product photo today).
- **On-device, offline**: no server, no internet, no training. A small ready-made image model turns each photo into a list of numbers (an "embedding"); a new snap is compared with the saved ones (cosine similarity) and the 3 nearest products are shown.
- Adding a product or a photo = just computing its numbers once. No retraining ever.
- **Always the top 3 to confirm**, never an automatic sale; a "None of these" button opens search.

## What it would need (estimates, check when we start)
- **An on-device model runtime**: `react-native-fast-tflite` (TensorFlow Lite) or `onnxruntime-react-native`. Both need native code: **not in Expo Go** → needs the "Sarry Dev" development build (and a normal EAS build to ship).
- **A small image model** for embeddings, e.g. MobileNetV3-Small or EfficientNet-Lite0, quantized: about **2–6 MB** as a file in the app.
- Camera + resize: `expo-camera` (have it) + `expo-image-manipulator` (have it) to make 224×224 pictures.
- Storage: the numbers per photo (about 1 KB each) in SQLite, no new library.
- **App size impact: roughly +8 to +20 MB** (runtime for 2 CPU types + the model). Today the APK is about 100 MB.
- Speed: one comparison should take well under a second on a budget phone; needs measuring.

## 1.8 Phase 1 (2026-10-28, ⚠ NOT TESTED)
See [[Version 1.8 plan]]: faster picture, warm-up + memory cache, 3 big tiles under the camera, learns from sales (v17 `learned`), habit tie-breaker, auto-sell switch.

## Learned from the test
- Snap photos should look like a real snap (item in the hand / on the counter). Egg's 2 photos were very different (0.16 alike) but a hand snap still found Egg at 0.60.
- A clear winner scored about 0.6; wrong products about 0.1–0.26. A "not sure" line around 0.35 looks reasonable (check with more products).

## Risks / open questions
- Lighting and similar-looking items (two kinds of bread) → that's why it always shows 3 to confirm.
- Needs the development build first ([[Release on Google Play]] is not needed; family builds are fine).

## Steps
1. **Reference photos** (works in Expo Go) — built 2026-10-28, ⚠ NOT TESTED. DB v15 table `snap_photos` (id, product_id, file, created_at); `SNAP_MIN` 3 / `SNAP_MAX` 5, `getSnapPhotos`, `addSnapPhoto`, `deleteSnapPhoto` (row only, file kept for Undo), `getSnapPhotoCounts` in db.ts. Product screen: **Photos for Snap (N of 5)** card on products without a factory barcode (same rule as the label button): Add photo (camera, 600 px), tap a photo = remove with Undo. Home big photo cards: "Snap photos N/3" pill until 3. Backups carry the photos.
2. **Sarry Dev build** — needs an OK (uses the EAS build quota).
3. **Matching**, in 3 parts:
   - **3a. Model runs on the phone** — done, tested 2026-10-28 (after [[Snap test - every photo scores 1.00]]). `react-native-fast-tflite` 3.0.1 + `react-native-nitro-modules` 0.37.1 + `jpeg-js` 0.4.4; model `assets/models/snap-embedder.tflite` (MediaPipe image embedder, MobileNet V3 small, Apache 2.0, 4.1 MB, input 1×224×224×3 float 0–1, output 1024 numbers); `metro.config.js` adds `tflite` to assetExts. `src/snap.ts`: `snapNeedsDevBuild`, `loadSnapModel` (library loaded with `require` inside the function so Expo Go doesn't crash), `embedPhoto(uri)`, `similarity(a, b)`. More → **Snap test** (`/snap-test`, developer tool: only shown in Sarry Dev, `__DEV__` and not Expo Go; never in the real APK): times the model, compares every Snap photo (own photos vs closest other product), Try a snap → top 3.
   - **3b. Save embeddings** — built 2026-10-28, ⚠ NOT TESTED. DB v16 `snap_photos.embedding` BLOB (1024 floats = 4096 bytes; `embeddingToBytes` / `bytesToEmbedding` in snap.ts). Read in the background when a photo is added (Sarry Dev); missing ones (Expo Go, Undo) are read the first time Snap runs. `findSnapMatches(db, uri)` → products sorted by their best photo's score. `SNAP_SURE` = 0.35.
   - **3c. Snap button** — built 2026-10-28, ⚠ NOT TESTED. Home: **Snap** pill next to Scan in the search bar (hidden in Expo Go) → photo (cropped square, deleted after) → sheet "Is it one of these?" (or "Not sure..." under 0.35): top 3 with photo, price, Sell (loose: ₱5–₱50 chips too), None of these. Counter Mode: **Snap** button next to Pick; the scanner camera pauses until the sheet closes; tap a product = sell 1 + add to the list.

## Done when
- [x] Step 1 built (⚠ NOT TESTED)
- [x] Phone: a no-barcode product → Add photo ×3 → the card says enough; tap one → removed → Undo brings it back; Home Loose chip: the pill is gone at 3; backup → restore keeps them (tested 2026-11-12)
- [x] Step 2: Sarry Dev build installed (tested 2026-11-12)
- [x] 3a: Snap test runs in Sarry Dev (tested 2026-10-28: model 28–328 ms to load, ~500 ms per photo; Egg / Rice / Bread all green: Rice 0.67 vs 0.26, Bread 0.68 vs 0.26, Egg 0.16 vs 0.13; a new egg snap → Egg 0.60, Rice 0.20, Bread 0.10)
- [x] 3b + 3c built (⚠ NOT TESTED)
- [x] 2026-10-28: moved into the camera ([[One camera for Scan and Snap]]): Home Snap pill + sheet removed; `BarcodeScanner` `onSnap` shutter; `SnapResults` sheet; Scan screen → Open, Scan to sell → Sell 1 / Price, Counter Mode → Add. Camera pictures are center-cropped to a square in `embedPhoto`. ⚠ NOT TESTED
- [x] Phone: Scan (Home pill) → Snap the egg → Egg first → Open; Scan to sell → Snap → Sell 1 → in the list; Counter Mode → Snap → Add → scanner comes back; Expo Go: no shutter (tested 2026-11-12)
- [ ] Step 3: snap shows the right product in the top 3 with 10+ products

## Links
[[Future Roadmap]] · [[Feedback 2026-10-24]]

## Gap found (audit 2026-11-02)
- Not proven in a real APK yet ([[no protocol assets_models_snapembedder]]); a face, hand or empty counter can still be sold as a product, and hands-free is on by default. Audit says wait: [[Sarry Audit 2026-11-02]].

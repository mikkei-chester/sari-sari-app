---
status: idea
version: later
---
# Snap to identify (future, don't build yet)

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

## Risks / open questions
- Lighting and similar-looking items (two kinds of bread) → that's why it always shows 3 to confirm.
- Needs the development build first ([[Release on Google Play]] is not needed; family builds are fine).

## Links
[[Future Roadmap]] · [[Feedback 2026-10-24]]

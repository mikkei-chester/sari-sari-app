---
date: 2026-10-28
status: fixed
---
# Failed to capture image

## Error message
`LOG  Couldn't take the Snap picture: [Error: Failed to capture image]` every time the Snap shutter was tapped in Scan to sell; no sheet appeared and the message stayed "Scan an item to sell it."

## Cause
`BarcodeScanner`'s `handleSnap` did `setFound(true)` before `takePictureAsync`. `found` makes `onBarcodeScanned` undefined, which turns barcode scanning off, and on Android expo-camera then REBUILDS the camera (`setShouldScanBarcodes` → `shouldCreateCamera = true` → `unbindAll()`, `ExpoCameraView.kt`). The picture being taken at that moment fails (`CameraExceptions.ImageCaptureFailed`).

## Fix
Keep every CameraView prop the same while snapping: a `snappingRef` (useRef) makes `handleScanned` ignore barcodes during the shot, and a `snapping` state only greys the shutter. `src/components/BarcodeScanner.tsx`.

## Lesson
Changing a camera prop can restart the camera. Before `takePictureAsync`, don't change `onBarcodeScanned`, `zoom`, `facing`, torch or similar. Use a ref to "pause" logic without touching the camera.

---
date: 2026-10-28
status: decided
---
# One camera for Scan and Snap

## Question
Home's search bar had a Search box + a Scan pill + a Snap pill (cluttered), and Counter Mode needed a second camera for Snap. Where should Snap live?

## Options
- **A: One camera.** Every scanner camera reads barcodes by itself and gets a Snap shutter for items with no barcode. The Snap pill leaves the search bar (moved, not removed).
- **B: Two round icon buttons** (barcode, camera) next to a shorter search box; two cameras stay.

## Decision
A (Mikkei, 2026-10-28). `BarcodeScanner` gets `onSnap` (a white shutter, picture taken with the same camera), results in the shared `SnapResults` sheet: Scan screen → Open, Scan to sell → Sell 1 (Price in Price check), Counter Mode → Add.

## Why
One place to point the camera, whatever the item. No second camera fighting the scanner in Counter Mode, no crop screen (the picture is center-cropped in code), and the search bar is back to Search + Scan.

## Update 2026-10-28
The 60 px round shutter in the middle was too big (covered the egg and the hint). Mikkei picked a small white **Snap pill in the bottom-left corner** over a smaller round shutter.

---
date: 2026-10-29
status: built
---
# Scan screens polish 2026-10-29

## Question
Mikkei sent Edit Product, Counter Mode (resting + camera) and Scan to sell screenshots: "fix the inconsistencies of the icons and really the spacing and everything you deemed wrong". ([[Polish and launch plan]] step 3)

## Options
- Only the icons.
- Everything visual found in the screenshots, nothing that changes how selling works.

## Decision
The second. Built (⚠ not tested):
- **Icons:** Scan to sell, Counter Mode and both cameras moved from outline Ionicons to filled Material (`undo`, `group`, `receipt-long`, `format-list-bulleted`, `add-circle`, `done-all`, `lock`, `storefront`, `check-circle` / `cancel`, `photo-camera`, `flashlight-on/off`, `cameraswitch`).
- **Undo** grey outline on both screens (Counter Mode had orange; orange = cash drawer / closing).
- **Counter Mode:** "Sold 1 × Egg" in the same green / red pill as Scan to sell; the basket is one card with lines between items instead of a card per item.
- **Camera:** the hint ("Put the item in the box") sits in one row beside the Snap pill: it was cut off under Counter Mode's short camera. Zoom / flash / flip 42 → 36 px (hitSlop 6 keeps the 48 px tap), 8 px from the edge, so they stop covering the box's corners.
- **Edit Product:** "Remove photo" right under the photo (it floated at the left under the whole row); no dashed "add here" border around a real photo; label "Barcode (optional)" + placeholder "Scan or type" (was cut off: "Scan or type (optior").

Not ours: the grey gear circle on every screenshot is Expo's developer-menu button (Expo Go / Sarry Dev only, draggable). It's not in the APK.

## Open (needs Mikkei)
- Same item scanned twice shows 2 rows (Egg, Egg). Group them as "Egg × 2 ₱20"? Changes what Undo removes (still the last one), so asked first.

## Why
Same action = same icon and color on every screen (consistency); text that's cut off is a bug at the counter.

Links: [[Home polish 2026-10-29]] · [[One camera for Scan and Snap]]

---
date: 2026-10-22
---
# Shrink photos with expo-image-manipulator

## Question
Product photos were saved full size (12 MP camera, cropped square, quality 0.5 → ~1–2 MB, ~36 MB in memory when shown). Heavy for cheap phones and for the daily backup ([[Cleanup and low-end phones]]).

## Options
- `expo-image-picker` alone: only has `quality`, no resize.
- `expo-image-manipulator` (official Expo, small, in Expo Go): resize + save as JPEG.
- A bigger image library: not needed.

## Decision
`expo-image-manipulator` (Mikkei approved, server stopped). New photos → 600 × 600 JPEG, compress 0.7 (`saveShrunk` in `src/photos.ts`, new `ImageManipulator.manipulate(...).resize().renderAsync()` API; the old `manipulateAsync` is deprecated). More → Backup → **Shrink old photos**: product photos over 200 KB → 600 px with the same file name. QR pictures are never shrunk (they must scan).

## Why
~20× smaller files, much less memory on cheap phones, smaller backups. Same look on the cards.

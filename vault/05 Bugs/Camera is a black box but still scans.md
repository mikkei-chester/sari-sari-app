---
date: 2026-10-18
status: fixed
---
# Camera is a black box but still scans

## Error message
No error. On the Scan to Sell screen the camera area was just black, but scanning still worked (hard to aim).

## Cause
The camera's parent box had `alignItems: "center"` (to center the "…" pause text). In a column layout, `alignItems: "center"` stops children from stretching sideways, so `<CameraView style={{ flex: 1 }}>` got **0 width**. The camera ran, but there was nothing to see.

## Fix
`src/app/sell.tsx`: removed `alignItems`/`justifyContent` from `cameraArea`. The "…" text got its own `pausedBox` with the centering. Also made the camera area taller (320).

## Lesson
`alignItems: "center"` on a parent = children only get the width they ask for. A child with `flex: 1` but no width collapses to 0. Center only the box that needs it.

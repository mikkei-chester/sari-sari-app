---
date: 2026-10-31
---
# Camera controls in side columns

## Question
Mikkei: on the scan camera, "the box and the text along with the snap button is kinda weird and misplaced". The Snap pill touched the box's bottom-left corner, and the hint shared its row instead of lining up with the box.

## Options
1. **Side columns:** Snap round on the left, controls on the right, both centered. No height lost.
2. **Toolbar under the camera:** the cleanest picture, but about 44 px less camera on an already tight screen.

## Decision
Option 1, Mikkei's pick. On every camera: Scan to sell, Counter Mode, Find, the older Expo Go camera. The hint sits centered under the box when there's room. The guided Snap camera keeps a pill under the box, because "Take it now" doesn't fit a round button.

## Why
Nothing can touch the box, and the counter keeps its camera height. The box stays the same size, because it marks exactly where Snap looks (`SNAP_BOX`), so moving it would make it lie.

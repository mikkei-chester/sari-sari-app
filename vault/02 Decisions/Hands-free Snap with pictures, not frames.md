---
date: 2026-10-28
status: decided
---
# Hands-free Snap with pictures, not frames

## Question
Mikkei: recognize loose items without tapping Snap, like a barcode scanner.

## Options
- **A: Pictures.** expo-camera takes a small silent picture about every second (no barcode in view), the model checks it. No new library, no build.
- **B: Frames.** react-native-vision-camera frame processors run the model on the live video 5–10×/s. Smoother, but a new camera library on 3 screens, a new build, SDK 57 support unchecked.

## Decision
A first (Mikkei: "your call"). Rules in `HandsFreeSnap`: changed-then-still, the empty counter learns itself, one sale per item. Clear match → added right away with Undo; close → 3 tiles; weak → ignored. Settings switch, on by default.

## Why
Try it today without a build. If the preview stutters or it's too slow on the store phone, B keeps the same rules.

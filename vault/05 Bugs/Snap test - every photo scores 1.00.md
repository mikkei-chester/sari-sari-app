---
date: 2026-10-28
status: fixed
---
# Snap test: every photo scores 1.00

## Error message
No error. More → Snap test showed "own photos 1.00 · closest other 1.00" for Egg, Rice and Bread, and Try a snap gave every product 1.00.

## Cause
`react-native-fast-tflite` 3 reuses ONE output buffer per model ("Pre-allocates a buffer per output tensor, reuses on subsequent calls", `cpp/HybridTfliteModel.cpp`). `new Float32Array(outputs[0])` is only a VIEW of that buffer, so every saved embedding pointed at the same memory and showed the last photo's numbers.

## Fix
`new Float32Array(outputs[0]).slice()` in `embedPhoto` (src/snap.ts): `.slice()` copies the numbers into our own array. JS-only, no new build.

## Lesson
A typed array made from an ArrayBuffer shares its memory. When a native library hands back a buffer, copy it before keeping it.

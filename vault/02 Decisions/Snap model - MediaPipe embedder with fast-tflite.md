---
date: 2026-10-28
status: decided
---
# Snap model: MediaPipe embedder with fast-tflite

## Question
Which runtime and which model recognize loose items on the phone, offline?

## Options
- Runtime: `react-native-fast-tflite` (TensorFlow Lite, 3.0.1, Nitro Modules) or `onnxruntime-react-native`.
- Model: train our own (needs a computer setup, data, time) or a ready-made **embedder** that turns any photo into numbers.
- Reading pixels: `jpeg-js` (plain JS) or a camera frame-processor library (VisionCamera, much bigger change).

## Decision
fast-tflite 3 + Google's MediaPipe image embedder (MobileNet V3 small, 224×224, 1024 numbers, 4.1 MB) + jpeg-js. Compare with cosine similarity in plain TypeScript.

## Why
No training ever: a new product is just new photos. The model's license (Apache 2.0) is written inside the file. fast-tflite only needs a metro setting for Expo. jpeg-js keeps us on expo-image-manipulator, which we already use. Risk: no source said fast-tflite 3 works on RN 0.86, so 3a is a load test first.

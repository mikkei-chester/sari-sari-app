---
date: 2026-10-27
status: decided
---
# QR with the amount: read QR Ph ourselves

## Question
How does Sarry make a GCash / Maya QR that already holds the amount?

## Options
- **A: A payment provider** (PayMongo, Xendit): real dynamic QRs + payment confirmation, but needs a server, an account and fees. Against [[Local SQLite, no server]].
- **B: Edit my own QR's text**: the QR Ph standard has an amount field (`54`) and a checksum (`63`). Add the amount, recalculate the checksum, draw a new QR. Offline and free.
- Drawing the QR: write our own QR drawer (long, easy to get wrong) or `react-native-qrcode-svg` (pure JS on top of `react-native-svg`, which we have; works in Expo Go).
- Reading my saved QR: the camera on a printed QR, or `scanFromURLAsync` from expo-camera on the screenshot I already pick (chosen: no second step).

## Decision
B, with `react-native-qrcode-svg` for drawing and `scanFromURLAsync` for reading. The QR Ph text code lives in `src/qrph.ts` without a library.

## Why
Offline, no account, no fees, and the money still goes straight to my wallet. Risk: a wallet may ignore the amount on a personal QR, so step 1 is a phone test before the checkout buttons. The app also can't confirm that the customer paid (same as today: I check my GCash).

## Links
[[GCash QR with the amount]]

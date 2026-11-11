---
date: 2026-10-26
---
# EAN-13 in-store codes for labels

## Question
What kind of code goes on labels for products without a barcode: QR, Code128 or EAN-13? And which library?

## Options
- QR: big, needs a QR generator library, slower to aim at.
- Code128: flexible text, longer label.
- **EAN-13 starting with 20**: the standard keeps 20–29 for a store's own use.

## Decision
EAN-13 `20` + product id + check digit, saved as the product's barcode (Mikkei: "your call"). Bars drawn by our own ~40-line encoder (`src/labels.ts`, the standard's L/G/R tables), no barcode library. PDF / printing with **expo-print** (Expo's own, works in Expo Go) + expo-sharing (already installed).

## Why
The scanner already reads EAN-13 fast and reliably on cheap cameras; in-store codes never clash with real products; the digits under the bars can be typed if a label is damaged; selling needs no change. Checked with a real decoder before building the screen.

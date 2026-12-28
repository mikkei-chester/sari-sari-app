---
date: 2026-12-25
---
# Sale slip - paper picture, text stays

## Question
A user wants to share a sale as a picture. What does it look like, how is it made, and does the
text stay?

## Options
- Look: **A. paper slip** like the in-app receipt, or **B. green header** with the total on top.
- Text: keep it (Share asks Picture or Text), or picture only.
- Bayad slips: now, or later.
- Making the picture: **draw it with `react-native-svg`** (already installed), or add a library
  that photographs a screen (`react-native-view-shot`), or `expo-print` (makes a PDF, not a picture).

## Decision
Mikkei: **A, keep text, sales only.** Made with `react-native-svg`.

## Why
- A looks like the receipt the store owner already sees.
- Text still works for SMS.
- No new library: the same way **Send QR in chat** already makes a PNG.
- Cost: an SVG doesn't wrap text by itself, so `src/slipLayout.ts` splits long names by guessing
  letter widths (a little wide on purpose, so names never run into prices).
- On BIR: the picture says "Sales record" and keeps the "not an official receipt or invoice" line.
  Never label it an invoice. See [[Sales record, not an official receipt]].

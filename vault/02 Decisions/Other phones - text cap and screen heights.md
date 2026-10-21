---
date: 2026-10-22
---
# Other phones - text cap and screen heights

## Question
Mikkei: "what if it's on another phone, it might break layouts?" Sarry was only checked on Mikkei's phone.

## Options
- Test on many phones (we don't have them).
- Make the risky parts adapt by themselves.

## Decision
1. **Text:** React Native also multiplies text by the PHONE's font size (`fontScale`, up to ~2). Our Extra large (1.3) × 2 = 2.6×. Now `font()` caps the two together at **1.6×** (`MAX_TEXT_SCALE` in `src/useTheme.tsx`, via `useWindowDimensions().fontScale`).
2. **Cameras:** Scan to sell 280 → at most 36% of the screen height; Counter Mode 190 → at most 26% (`useWindowDimensions().height`).
3. **Customer QR:** a square with `aspectRatio: 1`, `maxHeight: 380`, `flexShrink: 1`, so Done always fits.
Already fine: widths are % / flex (3 cards per row, tiles 32%), decoration circles are clipped, every long screen scrolls, sheets and receipts scroll, portrait only.

## Why
Covers the two things that break layouts on other phones (big system text, short screens) without new libraries.
**How to test on your own phone:** Settings → Display → **Display size: largest** (acts like a small phone) and **Font size: largest**, then open Home, Scan to sell, Counter Mode, a customer's QR.

---
date: 2026-10-20
status: decided
---
# Home: Compact POS + Stitch fonts

## Question
Which Home from Mikkei's Stitch picks: A "Compact POS" (`design/stitch/v2/home-compact.png`) or B the calm first Stitch Home? And add Stitch's fonts?

## Decision
**A + fonts** (Claude's recommendation; Mikkei: "go on, I'll see and decide").

## What that means
- **Fonts:** Plus Jakarta Sans (titles, labels, buttons, money) + Inter (normal text) via `@expo-google-fonts/plus-jakarta-sans` and `@expo-google-fonts/inter`, loaded with `useFonts` in `_layout.tsx`. Names in `fonts` (`src/theme.ts`). With a custom font, pick a `fontFamily` per weight instead of `fontWeight`.
- **Home:** search + "Scan" pill; money card (cash in drawer with small cents, Hide, "Drawer count ›" → Report, mini cards: sales today · utang balance with "N due" and "paid today"); 8 fast operations in 4 columns with subtitles + count bubbles (Fast Sell highlighted); 1-tap staples (★) with "+ Sell"; Inventory chips in one sideways row; product rows with **− 1 + Sell** (sells that quantity); the biggest utang as a reminder card at the bottom; Sold toast.
- **Left out:** E-Load (no feature; the 7th tile is Essentials), notifications bell, voice search, store name / avatar (no data yet), the per-row restock "+" (restock = Restock tile or the product screen).

Links: [[Design References]] · [[Home from the Stitch design]] · [[Design ownership and process]]

---
date: 2026-10-24
---
# Own icon style made with Manus

## Question
The app mixes two icon sets (solid Material icons + thin Ionicons on 15 older screens). Which single style should Sarry use?

## Options
1. A · Material filled (no install; finish moving the old screens)
2. B · Material Symbols rounded outline (one font file)
3. C · Lucide line icons (2 libraries)
4. **Sarry's own icon set**, drawn by Manus as SVG files in one style, matching her cartoon look

## Decision
Option 4 (Mikkei, 2026-10-24: "we want to have our own style"). Compared on the style picker page (artifact "Sarry Style Picker").

## Why
The app should feel like Sarry's own, not a stock icon kit. SVG (not PNG): sharp at every size and the app can recolor them (`stroke="currentColor"`: green when chosen, grey otherwise, dark mode).

## Update 2026-10-24
Manus's icon round came back empty (blank preview, no SVG files). Mikkei: "your call" → Claude draws the set in code, same rules: `src/icons/sarryIcons.ts`. One author + written rules = consistent.

## Update 2026-10-24 (later)
Mikkei: make them **cartoonish like Sarry**. Manus's second try (colored PNGs) was weak again (box icons identical, "-off" not grey; kept in `design/manus-2026-10-24/`). → Claude drew a **cartoon set**: thick dark outline + flat fills in Sarry's palette, a badge where icons would look alike (box ＋ / ↑ / !), automatic grey "off" versions. `src/icons/cartoonIcons.ts` + `SarryIcon`. The thin-line set (`sarryIcons.ts`) was retired.

## How
- Batch 1 = the 20 most-seen icons (tabs + main actions); batch 2 = the rest, with batch 1's sheet as the style reference (AI icon sets drift, so one batch can't be too big).
- Needs `react-native-svg` (Expo's, works in Expo Go). Icons go into the app as SVG text (`SvgXml`), so no extra build setup.
- Speech bubbles with feelings (talk, think, excited, worried, whisper) are drawn in CODE with the same library, not as pictures: they must grow with the text and follow dark mode.
- Sarry's looping pose animations were removed (Mikkei: "weird").

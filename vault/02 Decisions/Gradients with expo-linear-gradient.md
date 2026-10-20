---
date: 2026-10-20
status: decided
---
# Gradients with expo-linear-gradient

## Question
Mikkei: "apply some gradients, make it modern and clean". React Native has no gradients built in.

## Options
1. Fake it with see-through circles / layers (no install) — used for the money card's depth.
2. **expo-linear-gradient** (Expo's own, in Expo Go, tiny).
3. react-native-svg / Skia gradients — bigger, Skia needs Mikkei's OK.

## Decision
Option 2 (+ the circles from option 1).

## How it's used
- `src/components/Gradient.tsx`: `<Gradient tone="green" | "purple" style>` = diagonal gradient (top-left light → bottom-right deep). Colors in the theme: `gradGreenFrom/To`, `gradPurpleFrom/To` (light + dark sets).
- On: Home money card, Fast Sell tile icon, grid Sell buttons, the tab bar Scan circle (+ green glow), Utang total card (purple), customer balance card (purple, green when paid), Counter Mode total, and every filled green / purple `Button` (gradient layer behind the label).
- Keep it to these "hero" places: everything else stays flat and calm (Direction A "Clean & light").

Links: [[Design References]] · [[Stitch sizes, product grid, More as tool cards]]

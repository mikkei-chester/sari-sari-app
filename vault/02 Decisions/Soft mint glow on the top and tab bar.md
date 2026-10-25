---
date: 2026-10-25
---
# Soft mint glow on the top and tab bar

## Question
Mikkei (idea 3 in [[Feedback 2026-10-24]]): a gradient on the top bar and the bottom tab bar?

## Options
- **A · Soft**: a mint glow behind Home's top (logo, Sarry) fading into the page, and a faint green fade along the tab bar's top edge.
- **B · Bold**: a deep green band with a white logo, and a green tab bar with light icons.
(Preview: `design/sarry-gradient-bars.html`, claude.ai/artifact/EA5VpfwRb6uA7BhBb5zVss)

## Decision
**A**, picked by Mikkei on 2026-10-25, **"a bit more noticeable"**: theme colors `glowTop` (#c6e7d3 light / #25513b dark) and `glowTab` (#d6eedf / #22412f), stronger than the mock.

## Why
Keeps every label dark and easy to read for the parents; the green money card stays the star (B had three big greens fighting). Works in light and dark.

## How
- Home (`src/app/(tabs)/index.tsx`): an absolute `LinearGradient` behind the top (`glowTop` → page color), `pointerEvents="none"`; the list scrolls over it.
- Tab bar (`src/app/(tabs)/_layout.tsx`): `tabBarBackground` = `LinearGradient` `glowTab` → card.
- Other screens keep their plain header (only Home has the glow for now).

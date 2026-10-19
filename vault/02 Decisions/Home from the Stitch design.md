---
date: 2026-10-20
status: decided
---
# Home from the Stitch design

## Question
How do we turn the Google Stitch mockups ([[Design References]]) into the real Home screen?

## Decision
- **Rebuild, don't paste:** Stitch gives HTML (web); Sarry is React Native, so Home is rebuilt with our own components, reading Stitch's colors, sizes and spacing.
- **Icons:** filled **MaterialIcons** (same family as Stitch's Material Symbols), already in `@expo/vector-icons`: new `src/components/Icon.tsx`, `Button` got `mIcon`. Tab bar switched too. Other screens move from Ionicons to these one by one.
- **Tokens:** `src/theme.ts` colors set to Stitch's values (light + dark), cards get a 1px border and a lighter shadow, new `weight` (regular / semibold / bold).
- **Motion:** new `Toast` ("✓ Sold 1 × … · ₱…", slides down, Reanimated, idea from rnui.dev / gluestack) after Sell and Quick sell.
- **Left out on purpose:** the fake store name / profile button, "+12%", the tips note, "Edit row" (no data or feature behind them yet).
- **Fonts:** Stitch uses Plus Jakarta Sans + Inter. Not added yet: needs 2 packages (`@expo-google-fonts/...`) and adds a little to the APK. Ask Mikkei.

Links: [[Look - Direction A Clean and light]] · [[Design Brief]]

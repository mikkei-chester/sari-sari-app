---
updated: 2026-10-19
---
# Design Brief: the Sarry upgrade

The rules every screen follows from the [[Week 2 Plan]] onward. If a screen breaks one, fix the screen, not the rule.

## Who uses it
- Me and my parents (ages 18–50) running the sari-sari store.
- **One shared phone** for now. People pass it around, sometimes with one hand, sometimes in bright light.
- So: easy to read, hard to tap the wrong thing, nothing hidden behind tiny icons.

## Look
- **Keep the green brand** (the Sarry green from `src/theme.ts`, the logo).
- **Warm light background** (not cold grey, not pure white) with **soft cards** (rounded, light shadow).
- **True dark mode:** dark grey backgrounds and cards, **not pure black**. Green stays the brand color.
- Theme setting: **System / Light / Dark**.

## Text
- **Normal = the default size** (1×; 1.1× looked too heavy on the phone). Large 1.15×, Extra large 1.3×.
- **Peso amounts are bold** and the biggest thing in their card.
- Text size setting: **Normal / Large / Extra large**. Every screen must still work at Extra large: text wraps, nothing gets cut off.

## Tapping
- **Tap targets at least 48 px** tall and wide (the current `Button` is 44, so it goes up).
- **Every icon has a text label.** No icon-only buttons (the ⋯ and the 👁 get labels too). Exception: a few universal row actions ("+" restock, × clear, the scan circle in search) may be icon-only, with a screen reader label ([[Cleaner after the first screenshots]]).
- **One obvious main action per screen:** one big filled button; everything else is smaller or outlined.

## Motion
- **Subtle only**, with `react-native-reanimated` (already installed with the template):
  - press feedback (a small shrink when tapped)
  - sheets that slide up smoothly
  - money numbers that count up
- No bouncing, no long animations, nothing that slows down selling.

## Words
- All UI text goes through **translation keys** (i18next + expo-localization): **English, Tagalog, Bisaya**.
- English filled in first; Tagalog and Bisaya marked **TODO** until the translation pass (Phase 5).
- **Store terms stay the same in every language:** utang, puhunan, tubo, bayad. See [[Money words in the app]].

## Building blocks
- **No web UI libraries and no gluestack.** We build our own small design system:
  - **Theme tokens:** colors (light + dark), text sizes (scaled by the text-size setting), spacing, radius, shadow.
  - **About 8 shared components:** `Button`, `Card`, `Input`, `Badge`, `ListRow`, `Sheet`, `Header`, `EmptyState`.
- Screens use these components instead of their own one-off styles.
- Already exist and get upgraded: `Button`, `Card` (`src/components/`). New: `Input`, `Badge`, `ListRow`, `Sheet`, `Header`, `EmptyState`.

## Accessibility (checked in Phase 5)
- Screen reader labels on every button and icon (`accessibilityLabel`, `accessibilityRole`).
- Enough contrast in light AND dark mode.
- Everything usable at Extra large text.

## How design work is done
Claude owns the design decisions; Mikkei sends references and judges on the phone. Two directions before each screen redesign (Mikkei picks), a screenshot critique after each change, every choice in `02 Decisions/`. See [[Design ownership and process]] and [[Design References]].

## Related
[[Week 2 Plan]] · [[Design References]] · [[Look and feel from the reference pictures]] · [[Money words in the app]]

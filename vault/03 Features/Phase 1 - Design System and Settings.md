---
status: done
version: v9
phase: 1
---
# Phase 1: Design System and Settings

## What it does (one sentence)
Our own theme tokens + about 8 shared components, a Settings screen (theme, text size, language), and translations set up.

## Why the store needs it
My parents need bigger text, a dark mode, and their own language. One design system makes every later screen look and behave the same.

## Screens / UI
- **Settings screen:** Theme (System / Light / Dark), Text size (Normal / Large / Extra large), Language (English / Tagalog / Bisaya).
- Shared components: `Button`, `Card`, `Input`, `Badge`, `ListRow`, `Sheet`, `Header`, `EmptyState` (rules in [[Design Brief]]).

## Data it reads or writes
- `settings`: `theme`, `text_size`, `language`.

## Done when
- [x] Theme tokens: light + dark colors (dark grey, not black), text sizes scaled by the setting, spacing, radius (`src/theme.ts`: `lightColors`, `darkColors`, `textScales`, `spacing`, `minTap`). ⚠ NOT TESTED
- [x] Theme + text size available everywhere (`src/useTheme.tsx`: `ThemeProvider`, `useTheme()`, `useStyles(makeStyles)`; [[React context]]). ⚠ NOT TESTED
- [x] The 8 shared components, with Reanimated press feedback and a sliding `Sheet` (+ `Money` count-up, `PressableScale`; [[Reanimated]]). ⚠ NOT TESTED
- [x] The Settings screen saves theme / text size / language and applies them right away. ⚠ NOT TESTED
- [x] i18next + expo-localization: English filled in (`src/i18n/en.ts`), Tagalog and Bisaya files marked TODO ([[i18next for translations]], [[Translations with i18next]]). ⚠ NOT TESTED
- [x] Store terms (utang, puhunan, tubo, bayad) are the same in all languages (rule written at the top of en.ts / tl.ts / ceb.ts)
- [ ] Every screen uses `useTheme()` colors and translation keys (done screen by screen). **Colors + text size: ALL screens and components** (2026-10-20, ⚠ NOT TESTED). Translation keys: tab bar, titles, Settings, More, Home, Utang list, customer screen. **Other screens → Phase 5**

## Notes / links
- ⚠ Big change: right now every screen reads fixed colors from `src/theme.ts` inside `StyleSheet.create`, and `app.json` locks the app to light mode (`userInterfaceStyle: "light"`). For dark mode, styles must come from the hook instead. Do it in small screen-by-screen steps.
- New libraries: `i18next`, `react-i18next`, `expo-localization` (install with the server stopped). Reanimated is already installed.
- Decision notes to write when this starts: our own design system (no UI library), i18next.
- [[Week 2 Plan]] · [[Design Brief]]

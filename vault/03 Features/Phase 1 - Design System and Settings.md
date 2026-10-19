---
status: todo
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
- [ ] Theme tokens: light + dark colors (dark grey, not black), text sizes scaled by the setting, spacing, radius
- [ ] Theme + text size available everywhere (a React context + a `useTheme()` hook)
- [ ] The 8 shared components, with Reanimated press feedback and a sliding `Sheet`
- [ ] The Settings screen saves theme / text size / language and applies them right away
- [ ] i18next + expo-localization: English filled in, Tagalog and Bisaya files marked TODO
- [ ] Store terms (utang, puhunan, tubo, bayad) are the same in all languages
- [ ] Every screen uses `useTheme()` colors and translation keys (done screen by screen)

## Notes / links
- ⚠ Big change: right now every screen reads fixed colors from `src/theme.ts` inside `StyleSheet.create`, and `app.json` locks the app to light mode (`userInterfaceStyle: "light"`). For dark mode, styles must come from the hook instead. Do it in small screen-by-screen steps.
- New libraries: `i18next`, `react-i18next`, `expo-localization` (install with the server stopped). Reanimated is already installed.
- Decision notes to write when this starts: our own design system (no UI library), i18next.
- [[Week 2 Plan]] · [[Design Brief]]

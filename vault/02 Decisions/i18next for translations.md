---
date: 2026-10-20
status: decided
---
# i18next for translations

## Question
How do we show the app in English, Tagalog and Bisaya?

## Options
1. **Our own small `t()` function** over an object of words: tiny, but we'd rebuild what libraries already do (blanks like `{{name}}`, falling back to English, redrawing screens when the language changes).
2. **i18next + react-i18next + expo-localization:** the standard in React Native; works in Expo Go; `expo-localization` tells us the phone's language.

## Decision
Option 2 (Mikkei's choice in the [[Design Brief]]).

## Why
- `useTranslation()` gives each screen `t()`, and every screen redraws by itself when the language changes.
- `fallbackLng: "en"`: a word that's missing in Tagalog or Bisaya shows in English, so half-done translations are safe.
- TypeScript knows every key (`src/i18n/i18next.d.ts`), so a typo in a key is a red error.

## How it's set up
- `src/i18n/en.ts` (all the words), `tl.ts`, `ceb.ts` (TODO, Phase 5), `index.ts` (starts i18next), `types.ts`.
- Setting: Settings → Language (Same as the phone / English / Tagalog / Bisaya), saved as `settings.language`, handled in `ThemeProvider`.
- Store words stay the same in every language: utang, puhunan, tubo, bayad.
- Translated so far: tab bar, screen titles, Settings, More, Home, Utang list, customer screen. The rest in [[Phase 5 - Translations and Accessibility]].

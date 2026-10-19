---
confidence: 1
---
# Translations with i18next

## In my own words
Screens don't write words themselves. They ask for a word by its KEY, and i18next gives back the word in the chosen language. Blanks like `{{name}}` are filled in by the screen.

## Smallest example
```ts
// src/i18n/en.ts
export const en = { home: { lastSale: "Last sale: {{quantity}} × {{name}}" } };
```
```tsx
const { t } = useTranslation();
<Text>{t("home.lastSale", { quantity: 2, name: "Coke" })}</Text>  // "Last sale: 2 × Coke"
```

## Where I used it
- `src/i18n/` (setup + words), `src/app/settings.tsx` (Language), Home, Utang, More, tab bar, titles.

## Gotchas
- Never glue words together in code ("owes " + amount): word order differs between languages. Put the whole sentence in the file with a blank.
- Plurals: we use two keys (`resultsOne` / `resultsMany`) and pick one in code. Simple and works everywhere.
- A missing key in `tl.ts` shows the English word (fallback), not an error.
- `t()` inside a list defined OUTSIDE a component won't work (no `t` there): keep the KEYS in the list and call `t(key)` when drawing (see `THEME_CHOICES` in settings.tsx).
- Types: `PartialTranslations` uses a **mapped type** (`[K in keyof T]?`) to make every key optional.

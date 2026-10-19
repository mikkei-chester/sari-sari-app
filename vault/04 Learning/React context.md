---
confidence: 1
---
# React context

## In my own words
A way to share ONE value with every component inside a "provider", without passing it as a prop through every level. When the value changes, every component that reads it draws itself again. Good for app-wide things: the theme, the language, the logged-in user.

## Smallest example
```tsx
const ThemeContext = createContext<string>("light");

function App() {
  return (
    <ThemeContext.Provider value="dark">
      <Screen />
    </ThemeContext.Provider>
  );
}

function Screen() {
  const theme = useContext(ThemeContext); // "dark"
  return <Text>{theme}</Text>;
}
```

## Where I used it
- `src/useTheme.tsx`: `ThemeProvider` (in `src/app/_layout.tsx`, inside `SQLiteProvider` so it can read the saved settings) and the `useTheme()` hook.
- `useSQLiteContext()` from expo-sqlite was a context all along: `SQLiteProvider` is its provider.

## Gotchas
- `useTheme()` only works INSIDE the provider. That's why `_layout.tsx` has a separate `AppStack` component under `<ThemeProvider>`.
- Build the value with `useMemo`, or every redraw makes a "new" object and every screen redraws for nothing.
- Styles that use theme colors can't be a fixed `StyleSheet.create` at the top of the file any more: they're a `makeStyles(theme)` function + `useStyles(makeStyles)`.

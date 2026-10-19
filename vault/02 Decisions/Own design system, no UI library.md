---
date: 2026-10-20
status: decided
---
# Own design system, no UI library

## Question
For the v9 redesign (dark mode, text size, bigger tap targets), should we use a UI kit (gluestack, React Native Paper, Tamagui, NativeWind…) or build our own?

## Options
1. **A UI library:** many ready components, but a big download (APK size!), its own way of doing things to learn, and it fights our look.
2. **Our own small design system:** theme tokens + about 8 components, plain React Native + Reanimated (already installed).

## Decision
Option 2 (Mikkei's choice in the [[Design Brief]]).

## Why
- No new libraries, so the APK doesn't grow ([[APK is 188 MB]]).
- Every line is readable and ours to learn from.
- Dark mode + text size go through ONE hook: `useTheme()` in `src/useTheme.tsx` ([[React context]]).
- Components: `Button`, `Card`, `Input`, `Badge`, `ListRow`, `Sheet`, `Header`, `EmptyState` (+ `Money`, `PressableScale`) in `src/components/`.

## How screens use it
```tsx
const styles = useStyles(makeStyles);          // in the component
function makeStyles({ colors, font }: Theme) { // below it
  return StyleSheet.create({ title: { color: colors.text, fontSize: font(18) } });
}
```

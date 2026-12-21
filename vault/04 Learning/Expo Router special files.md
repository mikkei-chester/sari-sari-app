---
confidence: 1
---
# Expo Router special files

## In my own words
In `src/app/`, every file is an address. A few names starting with `+` or `_` are special instead: `_layout.tsx` wraps the screens, and `+not-found.tsx` is shown when an address matches no screen.

## Smallest example
```tsx
import { Redirect } from "expo-router";
export default function NotFound() {
  return <Redirect href="/" />; // swap this screen for Home
}
```

## Where I used it
`src/app/+not-found.tsx` (2026-12-21): a wrong link like `sarisariapp-dev://home` lands on Home instead of closing the app ([[App closes on an address that doesn't exist]]).

## Gotchas
- `<Redirect>` works like `router.replace`: Back doesn't return to the not-found screen.
- Home's address is `/`, not `/home`.

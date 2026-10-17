---
confidence: 1
topic: react
---
# useFocusEffect

## In my own words (one or two sentences)
Like [[useEffect]], but it runs every time the screen comes into view, including when I come back to it from another screen.

## Smallest example
```tsx
import { useFocusEffect } from "expo-router";
import { useCallback } from "react";

useFocusEffect(
  useCallback(() => {
    loadProducts();
  }, [])
);
```

## Where I used it in the app
- `src/app/index.tsx`: reload the [[Product List]] after adding a product

## Gotchas
- Wrap the function in `useCallback`. It makes React keep the same function between re-draws. Without it the effect runs far too often.
- Same rule as useEffect: the function can't be `async`. Call an async function inside it.

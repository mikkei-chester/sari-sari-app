---
confidence: 1
topic: react
---
# Moving between screens

## In my own words (one or two sentences)
With Expo Router, every file in `src/app/` is a screen and its file name is its address. `router.push("/add")` opens a screen on top, `router.back()` closes it.

## Smallest example
```tsx
import { router } from "expo-router";

<Pressable onPress={() => router.push("/add")}>...</Pressable>  // open src/app/add.tsx
router.back();                                                  // go back
```

## Where I used it in the app
- `src/app/index.tsx`: "+ Add Product" button
- `src/app/add.tsx`: back to the list after saving ([[Add Product]])
- `src/app/_layout.tsx`: `<Stack.Screen name="add" options={{ title: "Add Product" }} />` sets the header title

## Gotchas
- Going back does NOT re-create the list screen, so `useEffect` doesn't run again. Use [[useFocusEffect]].

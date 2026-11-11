---
confidence: 1
---
# useScrollToTop

## In my own words
A hook from `expo-router`. Give it a ref to a list, and tapping that screen's tab **again** (while you're already on it) scrolls the list back to the top. Most apps do this, so people expect it (Jakob's law).

## Smallest example
```tsx
const listRef = useRef<FlatList<Product>>(null);
useScrollToTop(listRef);
return <FlatList ref={listRef} data={products} ... />;
```

## Where I used it
Home (`src/app/(tabs)/index.tsx`) and Utang (`src/app/(tabs)/customers.tsx`), UX audit fix 3.

## Gotchas
- Only works on a screen that is directly a tab (the screen in `(tabs)/`).
- The ref has to be on the list itself (`ref={listRef}`), not on a View around it.
- Import it from `expo-router`, not `@react-navigation/native` (that package isn't in our package.json).

Related: [[Custom hooks and useRef]], [[FlatList]]

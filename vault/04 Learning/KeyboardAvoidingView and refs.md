---
confidence: 1
topic: react-native
---
# KeyboardAvoidingView and refs

## In my own words (one or two sentences)
KeyboardAvoidingView adds space at the bottom while the keyboard is open, so the screen gets shorter and a scroll view can show the box I'm typing in. A ref (`useRef`) gives code a handle on a component, e.g. to tell a list to scroll.

## Smallest example
```tsx
const listRef = useRef<FlatList<Product>>(null);

<KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
  <FlatList ref={listRef} ... />
</KeyboardAvoidingView>

// later: scroll row 5 near the top
listRef.current?.scrollToIndex({ index: 5, viewPosition: 0.1 });
```

## Where I used it in the app
- `src/components/KeyboardSafe.tsx`, around Home, product, form, customer, expenses, PIN, close the day
- `src/app/(tabs)/index.tsx`: restock scrolls its row to the top ([[Keyboard handling without a library]])

## Gotchas
- `?.` = "only if it's not null": `listRef.current?.scrollToIndex(...)` does nothing if the list isn't there yet.
- `scrollToIndex` fails for rows not drawn yet → `onScrollToIndexFailed` scrolls close first, then tries again.
- `FlatList<Product>` = a FlatList of Products (the `<...>` says what's in it).

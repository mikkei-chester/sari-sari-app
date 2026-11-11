---
confidence: 1
topic: react
---
# FlatList

## In my own words (one or two sentences)
A React Native component that shows a scrollable list from an array. Like `array.map()`, but it only draws the rows that are on screen, so it stays fast with hundreds of products.

## Smallest example
```tsx
<FlatList
  data={products}
  keyExtractor={(item) => item.id.toString()}
  renderItem={({ item }) => <Text>{item.name}</Text>}
/>
```

## Where I used it in the app
- `src/app/index.tsx`: the [[Product List]]

## Gotchas
- `renderItem` gets an object, not the product itself. `({ item })` pulls the product out of it.
- `keyExtractor` must return a **string**, so use `item.id.toString()`.
- Don't put a FlatList inside a `ScrollView`. It already scrolls.

## ListHeaderComponent: the whole screen scrolls (2026-11-06)
A `FlatList` can draw something above its rows with `ListHeaderComponent={header}`, and that part scrolls with the rows. Used on the GCash & load screen: the wallets, the Today / 7 / 30 switch and the totals are the header, so the whole screen scrolls instead of leaving the history a thin strip at the bottom. Put the padding in `contentContainerStyle`, not on a parent `View`.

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

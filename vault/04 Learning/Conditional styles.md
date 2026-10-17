---
confidence: 1
topic: react
---
# Conditional styles

## In my own words (one or two sentences)
Pick a different style depending on the data, like switching a CSS class. Use the ternary `condition ? a : b` right inside `style={...}`.

## Smallest example
```tsx
const isLow = item.stock <= item.lowStockLevel;
<Text style={isLow ? styles.lowStock : styles.stock}>{item.stock} left</Text>
```

## Where I used it in the app
- `src/app/index.tsx`: red stock number in the [[Product List]]

## Gotchas
- To work out a value first, `renderItem` needs `=> { ...; return (...) }` instead of `=> (...)`.
- `if` doesn't work inside JSX `{}`. Use the ternary there.

---
confidence: 1
---
# key: start a component over

## In my own words
React keeps a component's state while its `key` stays the same. Give it a new `key` and React throws the old one away and builds a fresh one, with empty state.

## Smallest example
```tsx
<ProductForm key={addedCount} />
```

## Where I used it
`src/app/add.tsx`: "Save and add next" counts up `addedCount`, so the form comes back empty, without clearing 15 boxes by hand.

## Gotchas
The new form loads its data again. Something still saving in the background must be waited for (`waitForSaves()`), or it is missing. See [[Saving in the background (optimistic)]].

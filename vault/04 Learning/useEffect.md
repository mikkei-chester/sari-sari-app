---
confidence: 1
topic: react
---
# useEffect

## In my own words (one or two sentences)
Code that runs **after** the screen appears, like loading data. The array at the end says when to run it again.

## Smallest example
```tsx
useEffect(() => {
  async function loadProducts() {
    const loaded = await getAllProducts(db);
    setProducts(loaded);
  }
  loadProducts();
}, [db]);
```

## Where I used it in the app
- `src/app/index.tsx`: load the [[Product List]] from SQLite when the screen opens

## Gotchas
- The function you give `useEffect` can't be `async`. Make an async function inside and call it ([[Async and Await]]).
- `[]` or `[db]` = run once. No array at all = run after EVERY re-draw, and if it calls `setProducts` that's an endless loop.

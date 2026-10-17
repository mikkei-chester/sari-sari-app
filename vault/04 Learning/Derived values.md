---
confidence: 1
topic: react
---
# Derived values

## In my own words (one or two sentences)
If something can be worked out from state, don't make it state. Just calculate it in the component; it's recalculated on every re-draw, so it's always up to date.

## Smallest example
```tsx
const [products, setProducts] = useState<Product[]>([]);
const [search, setSearch] = useState("");

// NOT state: worked out from the two states above
const shownProducts = products.filter((product) => {
  return product.name.toLowerCase().includes(search.toLowerCase());
});
```

## Where I used it in the app
- `src/app/index.tsx`: `shownProducts` (search) and `lowStockCount` ([[Product List]])

## Gotchas
- Making `shownProducts` its own state would mean keeping two lists in sync by hand. Easy to get wrong.
- `"anything".includes("")` is `true`, so an empty search shows everything.

---
confidence: 1
---
# memo and stable callbacks

## In my own words
`memo(Component)` tells React: "skip redrawing this if its props are the same as last time". Props are compared with `===`, so a NEW function or object every redraw breaks it. `useCallback(fn, [])` makes a function once; `useRef` lets that one function always call the newest code.

## Smallest example
```tsx
const Row = memo(function Row(props: { item: Product; onTap: (p: Product) => void }) { ... });

const tapRef = useRef(handleTap);
tapRef.current = handleTap; // newest version every redraw
const onTap = useCallback((p: Product) => tapRef.current(p), []); // never changes
<Row item={item} onTap={onTap} />
```

## Where I used it
Home `ProductCard` ([[VirtualizedList large list slow to update]]).

## Gotchas
- Change one item as a NEW object (`{ ...p, stock: p.stock - 1 }`) and keep the others as they are, so only that row redraws.
- `useDeferredValue(search)`: the box updates now, the slow list a moment later.

---
confidence: 1
topic: react
---
# Route params

## In my own words (one or two sentences)
Square brackets in a file name make a placeholder in the address. `src/app/product/[id].tsx` opens for `/product/1`, `/product/2`... and the screen reads which one with `useLocalSearchParams`.

## Smallest example
```tsx
// open it
router.push({ pathname: "/product/[id]", params: { id: item.id } });

// inside src/app/product/[id].tsx
const params = useLocalSearchParams<{ id: string }>();
const id = parseInt(params.id, 10);
```

## Where I used it in the app
- `src/app/product/[id].tsx`: product detail screen

## Gotchas
- Params always arrive as **text**. `parseInt` them.
- The `<Stack.Screen options={{ title }} />` inside a screen changes that screen's header title.
- A component can `return` early (`return null` while loading), like any function.

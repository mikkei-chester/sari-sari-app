---
confidence: 1
topic: typescript
---
# Omit and spreading props

## In my own words (one or two sentences)
`Omit<A, "x">` makes a new type: type A without the field `x`. `{...op}` on a component passes every field of an object as its own prop.

## Smallest example
```tsx
type TileProps = { index: number; title: string; onPress: () => void };
type FastOp = Omit<TileProps, "index">; // { title; onPress }

const op: FastOp = { title: "Sell", onPress: () => {} };
<Tile index={0} {...op} />                       // = index={0} title="Sell" onPress={...}
<Tile index={0} {...op} onPress={somethingElse} /> // a prop AFTER the spread wins
```

## Where I used it in the app
- `src/app/(tabs)/index.tsx`: the `fastOps` list feeds the 5 Home tiles and the More sheet

## Gotchas
- Order matters: a prop written after `{...op}` replaces the one inside `op`.
- `key` still has to be written separately in a `.map()`.

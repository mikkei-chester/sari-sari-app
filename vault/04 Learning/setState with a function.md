---
confidence: 1
topic: react
---
# setState with a function

## In my own words
Instead of giving `setX` the new value, give it a small function: React calls it with the CURRENT value and uses what it returns. Needed when the update runs many times quickly (holding a button), because a plain `setX(x + 1)` may still see an old `x`.

## Smallest example
```ts
const [expiresOn, setExpiresOn] = useState<string | null>(null);
// hold +: each step moves the date one day later
setExpiresOn((date) => (date === null ? null : addDays(date, 1)));
```

## Where I used it
`src/app/product/[id].tsx` already did it for the sell − / + (`setQuantity((current) => ...)`). `src/components/ProductPicker.tsx`: the Expires date's − / + (`RepeatPressable` calls `onStep` again and again while held). [[Expiry dates]]

## Gotchas
- The function must only compute and return; no saving or other side effects inside it.
- Related: [[useState]], [[Union types in useState]] (`string | null`).

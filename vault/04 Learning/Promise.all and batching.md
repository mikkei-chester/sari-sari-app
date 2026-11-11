---
date: 2026-10-29
confidence: 1
---
# Promise.all and batching

## In my own words
`await` one thing at a time = wait, then the next, then the next. `Promise.all([a, b, c])` starts them all together and waits until **all** are done, then gives back their results **in the same order** as I listed them.
React then draws the screen **once** for several `set...()` calls that run right after each other ("batching"). So: read everything first, then set everything = the screen appears complete, instead of building itself piece by piece.

## Smallest example
```ts
// Before: 3 waits, and the screen redraws after each set (things pop in)
setProducts(await getAllProducts(db));
setToday(await getSalesTotals(db, 1));
setStoreName(await getSetting(db, "store_name"));

// After: all 3 at once, then one redraw
const [products, today, storeName] = await Promise.all([
  getAllProducts(db),
  getSalesTotals(db, 1),
  getSetting(db, "store_name"),
]);
setProducts(products);
setToday(today);
setStoreName(storeName);
```
`const [a, b, c] = ...` = "array destructuring": the 1st result goes in `a`, the 2nd in `b`…

## Where I used it
Home `loadAll` (was ~17 waits), More `load`, Report `loadReport` (2026-10-29: Mikkei saw parts "pop out" while a screen loaded). Home and More also wait with a `loaded` flag and fade in whole.

## Gotchas
- If ONE of them fails, `Promise.all` fails as a whole → the `catch` runs (show "Couldn't load", don't leave the screen half empty).
- Keep the list and the names in the same order, or the wrong value lands in the wrong place.
- Don't use it when one read needs the answer of another (then they must wait for each other).

Links: [[Async and Await]] · [[Promise around a callback]]

---
confidence: 1
date: 2026-12-28
---
# Testing db.ts on the PC

## In my own words
A test is a small program that uses a function and complains if the answer is wrong. Node (the program that runs JS on the PC) has its own SQLite, so the REAL `src/db.ts` can run without a phone, on an empty database in memory.

## Smallest example
```js
test("taking 2 for the house lowers the stock", async () => {
  await takeForHome(db, productId, 2);
  assert.equal((await getProductById(db, productId)).stock, 8);
});
```

## Where I used it
`tests/`, run with `npm test` (about 3 seconds). `tests/testDb.mjs` makes the database.

## Gotchas
It checks the rules and the numbers, not the screens. The phone test is still needed.

---
confidence: 2
topic: js
---
# Async and Await

## In my own words
Some work takes time (reading the database). A **Promise** is "I'll give you the answer later." `await` pauses *this function* until the answer arrives, without freezing the whole app.

## Smallest example
```js
async function loadProducts(db) {
  try {
    const rows = await db.getAllAsync("SELECT * FROM products");
    setProducts(rows);
  } catch (error) {
    console.log("Couldn't load products:", error);
  }
}
```

## Where I'll use it
- Every SQLite read/write (Days 6–7 of [[Week 1 Plan]])

## Gotchas
- `await` only works inside an `async` function.
- Forgetting `await` gives you a Promise object, not the data.
- `useEffect` can't be `async` directly — define an async function inside it and call it.
- Event loop in one line: JS does one thing at a time; slow work waits "off to the side" and its callback runs when the main work is free.

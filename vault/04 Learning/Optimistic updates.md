---
confidence: 1
---
# Optimistic updates

## In my own words
Show the result the moment someone taps, and save in the background. If saving fails, put it back and say so. It feels instant because the screen doesn't wait for the database.

## Smallest example
```ts
const before = method;
setMethod(chosen); // the chip changes at once
try {
  await changeReceiptMethod(db, id, chosen);
} catch (error) {
  setMethod(before); // saving failed: back to how it was
}
```

## Where I used it
Home tap to sell, stars, payment chips on receipts, ticks and quantities on the shopping list.

## Gotchas
- Only when failing is rare and undoing is easy.
- Not for Bayad, utang, restores or closing the day: "saved" must be true before the screen says it.
- A related trick: `useQuickClose` hides a popup first and tells the big screen behind it one frame later.

Links: [[Promise.all and batching]]

---
confidence: 1
topic: sql
---
# SQL transactions

## In my own words (one or two sentences)
A group of database changes that happen **all together or not at all**. If one step fails, the earlier steps get undone.

## Smallest example
```ts
await db.withTransactionAsync(async () => {
  await db.runAsync("UPDATE products SET stock = stock - 1 WHERE id = ?", id);
  await db.runAsync("INSERT INTO sales (product_id, quantity, price_each) VALUES (?, ?, ?)", id, 1, price);
});
```

## Where I used it in the app
- `src/db.ts`: `sell`, `restock` and `undoSale` ([[Sell and Restock]])

## Gotchas
- `runAsync` returns `changes` = how many rows changed. `0` means the `WHERE` matched nothing (e.g. already sold out).
- `CURRENT_TIMESTAMP` is UTC, 8 hours behind the Philippines. Use `datetime(sold_at, 'localtime')` when showing or grouping by day.
- The app has ONE database connection. Two `withTransactionAsync` running at the same time (a sale saving while
  Undo is tapped) clash: "cannot start a transaction within a transaction", or one's writes land in the other.
  So every transaction in `db.ts` goes through `runInTransaction` (a queue: they wait in line). Never call it
  from inside another one: it would wait for itself forever (2026-11-19).

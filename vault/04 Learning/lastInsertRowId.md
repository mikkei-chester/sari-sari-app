---
confidence: 1
topic: sql
---
# lastInsertRowId

## In my own words (one or two sentences)
After an `INSERT`, `db.runAsync` gives back a result; `result.lastInsertRowId` is the id SQLite just gave the new row. Use it to link other rows to the new one.

## Smallest example
```ts
const result = await db.runAsync("INSERT INTO receipts (method) VALUES (?)", "cash");
const receiptId = result.lastInsertRowId;
await db.runAsync("UPDATE sales SET receipt_id = ? WHERE id = ?", receiptId, 12);
```

## Where I used it in the app
- `saveReceipt`, `saveShoppingTrip`, `addProduct` (Shopping list → Add as product) in `src/db.ts`

## Gotchas
- Do the INSERT and the linking in one `withTransactionAsync`, so you never get half of it ([[SQL transactions]]).
- `INSERT INTO t DEFAULT VALUES` inserts a row where every column takes its default.

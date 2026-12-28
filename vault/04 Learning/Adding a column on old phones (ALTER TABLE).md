---
confidence: 1
topic: sql
---
# Adding a column on old phones (ALTER TABLE)

## In my own words
`CREATE TABLE IF NOT EXISTS` only runs when the table is missing. On a phone that already has the table (Sarry's store data) it does nothing, so a new column never gets there. So `setUpDatabase` asks SQLite which columns the table has (`PRAGMA table_info`) and adds the missing one with `ALTER TABLE … ADD COLUMN`. Old rows get NULL (or the DEFAULT).

## Smallest example
```ts
const cols = await db.getAllAsync<{ name: string }>("PRAGMA table_info(restocks)");
if (!cols.some((column) => column.name === "expires_on")) {
  await db.execAsync("ALTER TABLE restocks ADD COLUMN expires_on TEXT");
}
```

## Where I used it
`src/db.ts` → `setUpDatabase`, v18: `restocks.expires_on` for [[Expiry dates]] (and every older column, v1–v17).

## Gotchas
- Never change or remove the old columns this way: only add. Data on the phone stays.
- Restoring an old backup runs `setUpDatabase` again, so the column gets added there too.
- `.some(...)` = "is there at least one item where this is true?" → true / false.

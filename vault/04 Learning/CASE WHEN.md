---
confidence: 1
topic: sql
---
# CASE WHEN

## In my own words (one or two sentences)
SQL's "if": for each row it picks one value or another. Inside `SUM` it lets me add up only some rows.

## Smallest example
```sql
SELECT SUM(CASE WHEN cost_each IS NOT NULL
                THEN quantity * (price_each - cost_each)
                ELSE 0 END) AS profit
FROM sales;
```

## Where I used it in the app
- `src/db.ts`: `getSalesTotals` → profit and "sales without cost" on the Sales Report

## Gotchas
- Use `IS NULL` / `IS NOT NULL`, never `= NULL` (that's never true).
- Unknown cost = NULL, not 0. 0 would mean "free" and make the profit too high.

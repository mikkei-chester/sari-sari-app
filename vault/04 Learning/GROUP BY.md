---
confidence: 1
topic: sql
---
# GROUP BY

## In my own words (one or two sentences)
Puts rows with the same value into one group and gives ONE result row per group. `SUM`/`COUNT` then add up inside each group.

## Smallest example
```sql
SELECT product_id, SUM(quantity) AS quantity, SUM(quantity * price_each) AS pesos
FROM sales
WHERE date(sold_at, 'localtime') = date('now', 'localtime')
GROUP BY product_id
ORDER BY pesos DESC;   -- 5 Coke sales → 1 row "Coke ×7 ₱140"
```

## Where I used it in the app
- `src/db.ts`: `getTodayByProduct` → today's best-sellers on `/today`

## Gotchas
- Without GROUP BY, `SUM` adds up ALL rows into one number (that's `getTodayTotals`).
- "Today" must use `'localtime'` on both sides, or sales before 8 AM land on yesterday (UTC).
- `price_each` (saved at sale time) keeps old totals right when prices change.

---
confidence: 1
topic: sql
---
# LEFT JOIN

## In my own words (one or two sentences)
A normal JOIN only keeps rows that match on both sides. A LEFT JOIN keeps EVERY row of the left table, even with no match; the missing side becomes NULL.

## Smallest example
```sql
SELECT products.name, COALESCE(SUM(sales.quantity), 0) AS sold14
FROM products
LEFT JOIN sales ON sales.product_id = products.id
     AND date(sales.sold_at, 'localtime') >= date('now', 'localtime', '-13 days')
GROUP BY products.id;   -- products that never sold still show, with 0
```

## Where I used it in the app
- `src/db.ts`: `getProductMovement` → Insights: running out soon, slow movers

## Gotchas
- Put the date filter in the `ON` part. In `WHERE` it would drop the products with no sales again.
- `SUM` of nothing is NULL → wrap in `COALESCE(..., 0)` ([[SQL subqueries and COALESCE]]).

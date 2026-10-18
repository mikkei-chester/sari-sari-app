---
confidence: 1
topic: sql
---
# SQL subqueries and COALESCE

## In my own words (one or two sentences)
A subquery is a small `SELECT` inside another one, in brackets. It can use the outer row's values, so it runs once per row. `COALESCE(x, 0)` gives 0 when x is NULL (nothing).

## Smallest example
```sql
SELECT customers.id, customers.name,
       COALESCE((SELECT SUM(amount) FROM utang_entries
                 WHERE utang_entries.customer_id = customers.id), 0) AS taken
FROM customers;
```

## Where I used it in the app
- `src/db.ts`: `getCustomersWithBalance` (utang − payments per customer) → [[Utang Tracker]]

## Gotchas
- `SUM` of zero rows is **NULL**, not 0. NULL − 5 = NULL, so always wrap it in `COALESCE(..., 0)`.
- Doing the adding in SQL means the phone gets 1 small row per customer, not every entry.

---
confidence: 1
topic: sql
---
# UNION ALL

## In my own words (one or two sentences)
Glues the rows of two SELECTs into one list. Both SELECTs must give the same columns in the same order, so I add a label column to tell them apart.

## Smallest example
```sql
SELECT 'utang' AS kind, id, amount, created_at AS at FROM utang_entries WHERE customer_id = ?
UNION ALL
SELECT 'payment' AS kind, id, amount, paid_at AS at FROM utang_payments WHERE customer_id = ?
ORDER BY at DESC;
```

## Where I used it in the app
- `src/db.ts`: `getUtangHistory` → customer screen history ([[Utang Tracker]])

## Gotchas
- `UNION` (without ALL) also removes duplicate rows. `UNION ALL` keeps everything (what we want).
- `ORDER BY` at the end sorts the whole combined list.
- Ids can repeat between the two tables, so the list key is `kind-id`.
- TypeScript: `kind: "utang" | "payment"` = a union of exact texts. Only those two words are allowed.

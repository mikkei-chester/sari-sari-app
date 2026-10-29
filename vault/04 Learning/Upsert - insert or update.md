---
confidence: 1
---
# Upsert: insert or update

## In my own words
One SQL line that adds a row, or changes it if a row with that key is already there. No "does it exist?" check first.

## Smallest example
```sql
INSERT INTO snap_trust (product_id, right_picks) VALUES (12, 3)
ON CONFLICT(product_id) DO UPDATE SET right_picks = excluded.right_picks;
```
`excluded` = the values I tried to insert.

## Where I used it
`setSnapTrust` in `src/db.ts` ([[Snap that calibrates itself]] step 2).

## Gotchas
- Needs a PRIMARY KEY or UNIQUE column to "conflict" on (here `product_id`).

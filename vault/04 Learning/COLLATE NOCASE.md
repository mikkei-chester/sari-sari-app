---
confidence: 1
topic: sql
---
# COLLATE NOCASE

## In my own words (one or two sentences)
Tells SQLite to compare or sort text without caring about capital letters. By default "Zeny" sorts before "ana", and "nena" ≠ "Nena".

## Smallest example
```sql
SELECT id FROM customers WHERE name = ? COLLATE NOCASE;     -- "nena" finds "Nena"
SELECT id, name FROM customers ORDER BY name COLLATE NOCASE; -- ana, Nena, Zeny
```

## Where I used it in the app
- `src/db.ts`: `getCustomers` (sort) and `addCustomer` (no duplicate names) → [[Utang Tracker]]

## Gotchas
- Only ignores A–Z capitals, not spaces. "Nena " ≠ "Nena", so `trim()` the name first.

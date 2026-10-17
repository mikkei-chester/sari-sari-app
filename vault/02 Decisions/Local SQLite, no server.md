---
date: 2026-10-17
status: decided
---
# Local SQLite, no server

## The question
Where does the store's data live?

## Options I considered
- **Cloud backend (Firebase/Supabase):** sync across phones, but needs internet and accounts.
- **AsyncStorage:** simple key-value, but awkward for sales history and queries.
- **SQLite on the phone (expo-sqlite):** real tables and queries, works offline.

## Decision
expo-sqlite, stored on the phone.

## Why
The store must work when the internet is down, and only one phone uses it. SQLite handles products, sales and utang as proper tables, and I can add an export/backup in v3.

## When I'd revisit this
If more than one phone needs the same data (e.g., family members selling at the same time).

---
date: 2026-10-18
status: decided
---
# SQLiteProvider and a db.ts file

## The question
How do screens get the database, and where does the SQL live?

## Options I considered
- **A:** Each screen opens the database itself with `openDatabaseAsync` and writes its own SQL.
- **B:** `<SQLiteProvider>` in `src/app/_layout.tsx` opens it once. Screens get it with `useSQLiteContext()`. All SQL goes in `src/db.ts`.

## Decision
B.

## Why
The database opens once and the tables get set up before any screen uses them. Screens stay short, and if a query is wrong there's one file to look in. It also fits [[SQLite before second screen]]: every screen shares the same database.

## When I'd revisit this
If `db.ts` gets too long, split it (e.g. `db/products.ts`, `db/utang.ts`).

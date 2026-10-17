---
date: 2026-10-18
status: decided
---
# Archive products instead of deleting

## The question
What happens when I "remove" a product?

## Options I considered
- **A: Archive.** Add an `archived` column (0 = in use, 1 = removed). Lists hide archived products. The row stays.
- **B: Real delete + its history.** `DELETE` the product and its `sales` / `restocks` rows. Past totals change.
- **C: Delete only if never sold.** Others can't be removed at all.

## Decision
A: archive.

## Why
`sales` and `restocks` point at products by id. Deleting would leave old sales pointing at nothing, so v3 reports (best-sellers, daily totals) would lose names and money. Archiving keeps the history whole, and a wrong tap can be undone.

## When I'd revisit this
If the database gets big with hundreds of old archived products (unlikely for one store).

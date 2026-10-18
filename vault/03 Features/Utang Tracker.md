---
status: done
version: v2
---
# Utang Tracker

## What it does
Track who owes the store money, for what, and mark it paid (fully or partly).

## Why the store needs it
Utang lives in a notebook today and is easy to lose track of.

## Screens / UI
- List of customers with total owed
- Customer detail: each utang entry (items, amount, date), **Add payment** button

## Data it writes
- `customers`, `utang_entries`, `utang_payments` (see [[Data Model]])

## Done when
- [x] Add a customer
- [x] Record utang (optionally linked to a sale: Put on utang from Scan to sell)
- [x] Record partial / full payment
- [x] Total owed is always correct (worked out from entries − payments, never stored)

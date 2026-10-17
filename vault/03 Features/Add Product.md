---
status: doing
version: v1
---
# Add Product

## What it does
Form to add a new item: name, price, starting stock, low-stock level.

## Why the store needs it
New items arrive from the supplier all the time.

## Screens / UI
- Text inputs: name, price, stock, low-stock alert (default 5)
- Save button → back to [[Product List]]

## Data it writes
- Table: `products`

## Done when
- [x] ~~Form saves to state~~ (skipped on purpose, see [[SQLite before second screen]])
- [x] Form saves to SQLite
- [x] Can't save with an empty name or negative price
- [ ] Edit / delete an existing product (edit done 2026-10-18, delete next)

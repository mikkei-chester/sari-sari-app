---
status: todo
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
- [ ] Form saves to state
- [ ] Form saves to SQLite
- [ ] Can't save with an empty name or negative price
- [ ] Edit / delete an existing product

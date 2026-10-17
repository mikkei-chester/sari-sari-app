---
status: doing
version: v1
---
# Product List

## What it does
Shows every product with its price and how many are left.

## Why the store needs it
Quick look at what's in stock without checking the shelves.

## Screens / UI
- Scrollable list (`FlatList`): name, price (₱), stock count
- Search bar at the top (nice to have)
- Tap a product → [[Sell and Restock]]

## Data it reads
- Table: `products` (see [[Data Model]])

## Done when
- [x] Shows hardcoded fake products
- [ ] Shows products from SQLite
- [ ] Low stock items look different (red number)

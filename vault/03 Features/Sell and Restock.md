---
status: doing
version: v1
---
# Sell and Restock

## What it does
- **Sell:** one tap subtracts stock and records the sale.
- **Restock:** add a quantity when the delivery arrives.

## Why the store needs it
This is the main thing the app does all day. It has to be fast — one tap per sale.

## Screens / UI
- Product detail: big **Sell 1** button, quantity picker for multiple
- **Restock** button with a number input

## Data it writes
- `products.stock` (update)
- `sales` (new row per sale), `restocks` (new row per delivery)

## Done when
- [x] Sell lowers stock in state
- [x] Can't sell below 0
- [ ] Sale and restock saved in SQLite with date/time

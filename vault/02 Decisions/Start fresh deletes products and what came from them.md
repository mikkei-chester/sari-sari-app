---
date: 2026-11-01
---
# Start fresh deletes products and what came from them

## Question
Mikkei wants an option to delete all products, with a warning, for a fresh restart. Sales, receipts and more point to products. What happens to them, and to utang?

## Options
1. Delete products only: sales would point at nothing, and reports would break.
2. Reset the whole app: also erases who owes what, which is real money.
3. **Delete products and everything made from them; keep what people owe.**

## Decision
Option 3, Claude's call. In Backup & restore → Start fresh: PIN every time, a sheet saying what goes and stays, Back up first, type DELETE. Then a safety copy, so Undo brings it back.

Utang stays, with `from_sale` and `receipt_id` cleared, so reports don't subtract it from sales that are gone. Photo files stay on the phone, because the safety copy holds only the data and Undo needs the pictures. They use some storage until a later cleanup, which isn't built.

## Why
A customer's debt doesn't vanish because the product list was reset. It's the one mistake here that can't be rebuilt, so it needs the strongest warning in the app, and Undo.

---
status: done
version: v9
---
# Shopping List

## What it does (one sentence)
A checklist of what to buy from the supplier: running-low products added with one tap (with how many), plus anything typed by hand; ticked while buying; deliveries tick themselves.

## Why the store needs it
Mikkei (2026-10-20): "generate a shopping list, especially for what's running out, add products, and if there's a receipt, check it off".

## Screens / UI
- `/shopping-list` (Home → Shopping tile): green gradient card (items left to buy, about how much puhunan), **Add low stock (N)**, **Add item** (sheet: choose products with the picker, or type something new + how many), rows (tick, photo, name, "N on the shelf" / "new item" / "in stock ✓", − qty +, ×), **Add bought items to stock (N)**, **Share list** (text), **Clear bought**. Rows slide when they move (Reanimated `LinearTransition`).

## Data it reads or writes
- New table `shopping_list` (id, product_id NULL = typed by hand, name, quantity, checked, stocked, created_at). In `setUpDatabase` (CREATE IF NOT EXISTS), so old phones/backups get it too.
- `restock()` now also ticks the product on the list (checked = 1, stocked = 1): the "receipt" idea = when the delivery is recorded, it's checked off.
- Suggested quantity (`suggestedQuantity`): enough for ~7 days at the last 14 days' speed, at least back to 2× the alert level, at least 1.

## Done when
- [x] Add low stock with suggested quantities. ⚠ NOT TESTED
- [x] Add products or typed items; − / + quantity; delete. ⚠ NOT TESTED
- [x] Tick while buying; restock ticks it; "Add bought items to stock" restocks all ticked. ⚠ NOT TESTED
- [x] Share as text, clear bought. ⚠ NOT TESTED
- [x] Tested on the phone (Mikkei, 2026-10-20: "all good")

## Notes / links
- Later: scan a supplier receipt with the camera to tick items (needs text recognition = a bigger library) → [[Future features]].

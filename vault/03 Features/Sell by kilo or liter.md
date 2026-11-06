---
status: todo
version: 1.8
---
# Sell by kilo or liter

Mikkei, 2026-10-29: cooking oil, rice, sugar: sold by measure, different sizes each time. Picked "Price per kg + stock".

## What it does
- Product form: **Sold by** piece / kg / liter. With kg or L: **price per kg** (₱60/kg) and stock in kg ("a 25 kg sack").
- Selling (tap or hold the card): chips **¼ · ½ · 1 kg** and peso chips **₱10 · ₱20 · ₱50** (Sarry works out the weight: ₱20 of ₱60/kg sugar = 0.33 kg). Other → type kg or ₱.
- Stock with decimals: "18.5 kg left"; low stock in kg ("alert at 3 kg"); restock "+1 sack (25 kg)" via the pack.
- Report: pesos as usual; "items sold" counts a kg sale as 1 sale, not 0.33 items.

## Why after 1.7.0 (Sunday's build)
Stock and `sales.quantity` are whole numbers everywhere today (− / + pickers, "N left", receipts, reports, CSV export, undo). Decimals touch most screens, so it needs its own version and a full test, not the 2 days before Sunday's build. So it opens 1.8.

## How (draft)
- DB: `products.unit` ('pc' | 'kg' | 'L'), stock and `sales.quantity` may hold decimals (SQLite keeps REAL in an INTEGER column, but every place that rounds or uses `Number.isInteger` must be checked).
- `formatQuantity(q, unit)` → "0.25 kg", "3 pcs".
- Loose items (no stock) stay as they are: peso chips.

## Done when
- [ ] Spec agreed with Mikkei (units, chips, rounding: 2 decimals?)
- [ ] Built in steps: form → selling → stock / low stock → reports / export
- [ ] Tested on the phone

## Gap found (audit 2026-11-02)
- Confirmed: nothing in the code yet. Waits for how big the loose share is (question 1 in [[Sarry Audit 2026-11-02]]).

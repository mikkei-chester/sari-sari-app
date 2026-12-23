---
status: todo
version: after 1.10.0
---
# Plan for store owners' suggestions 2026-12-22

Planned by Opus from [[Feedback 2026-12-22]], by reading the code. Nothing was run or phone-tested; new tables and columns are proposals.

**First:** install 1.10.0 and phone-test [[Sell a whole pack]] (receipt and report unticked). Items 3-4 build on it.

## Build order
| # | Item | Size | Change | Risk | Ask the owner first |
|---|---|---|---|---|---|
| 1 | GCash details typed in (name, number, reference, note); search in History, warn on a reused reference | M | `services` + 4 columns; `db.ts`, `ServiceSheet.tsx`, `services.tsx`, `en.ts` | names/numbers go into backups: check privacy wording; keep off widgets | Which fields are a must? How long to keep? |
| 2 | Sell a case from Scan to sell (today only Home and product screen) | S-M | no DB; `sell.tsx`, `db.ts` | `groupItems()` groups by name and keeps the first price: group by product AND price first | Do cases go on utang? |
| 3 | More pack sizes + half case (main pack stays for restocking) | M | new `product_packs` (product, name, size, price); form, Home, product screen, basket | add to `deleteAllProducts`; price history won't record pack prices | Pieces and price per size? Is half case exactly half? |
| 4 | Mixed-flavor case at case price | M | `sales.mix_id`; `db.ts`, `sell.tsx`, `openBasket.ts`, `transactions.tsx` | Undo must remove the whole mix; all or nothing if a flavor is short; no `sell()`/`saveReceipt()` inside `runInTransaction` | Same case price for all flavors? Mixed half case? Bottle deposit? |
| 5 | Note per sale item | S-M | `note` on `sales`, `voided_sales` | receipt grouping would hide notes; copy on void | 3 real examples? Customer sees it? |
| 6 | Kilo / liter ([[Sell by kilo or liter]]), store grams / mL | L | `products.unit`; almost every selling screen, reports, export | highest: "items sold" would count 250 g as 250; don't switch products with history | Which items? Weigh or sell by peso? |
| 7 | Retail / Pick-up / Delivery price: **not yet** | L | prices on products and packs; `price_type` on sales | wrong type = wrong utang | Per piece, case or both? Delivery fee instead? |
| 8 | Read the GCash screenshot: **later, after 1 is used** | M-L | no DB; needs a reader library and a new build | misread digits; SDK 57 support NOT verified (`expo-text-extractor`, `expo-mlkit-ocr`) | 5-10 sample screenshots, private parts covered |
| 9 | Helper accounts: **not yet** | M-L | helper name on sales (a label, not security) | voids, bayad, GCash need it too | Same phone? What must helpers not see? |
| 10 | Internet / second phone: **not yet** | very large | server, logins ([[Local SQLite, no server]]) | restoring on a 2nd phone is a copy, not sync | For safety, viewing from away, or two sellers? |

Item 1 built 2026-12-23, not phone-tested ([[GCash and load services]] step 6). Questions for the owners: [[Owner questions 2026-12-23]].

## Every database change
Add in `setUpDatabase` (check `PRAGMA table_info`, then `ALTER TABLE`), empty by default. Back up the store phone first; test restoring an old backup.

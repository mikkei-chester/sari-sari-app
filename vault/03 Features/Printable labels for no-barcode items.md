---
status: doing
version: 1.6
---
# Printable labels for no-barcode items

## What it does (one sentence)
Products without a barcode get their own code and a printable label (name, price, barcode); scanning the label sells the item like any factory barcode.

## Why the store needs it
Mikkei (2026-10-26): loose / homemade items are slow to sell (search or scroll). A sticker turns them into one quick scan.

## How it works
- **More → Print labels** (or **Print a label** on a product without a barcode, which opens it for just that product).
- The list = products with no barcode + ones that already got a label code (to print again). Choose copies (0–99) per product.
- **Print or save as PDF** = the phone's print screen (has Save as PDF); **Share the PDF** = the share menu (Drive, Messenger, a computer).
- **24 labels per A4 sheet** (3 × 8, 70 × 37 mm stickers; plain paper + scissors works too). Each label: name, price (as of printing), barcode, the digits, the store name.
- The code is an **EAN-13 in-store code**: `20` + the product id (10 digits) + a check digit, e.g. id 123 → `2000000001234`. Saved as the product's barcode the first time it's printed → scanning needs no new code. See [[EAN-13 in-store codes for labels]].
- Files: `src/labels.ts` (code, bars, sheet HTML; no barcode library), `src/app/labels.tsx`, `setProductBarcode` in db.ts, `expo-print` (new).

## Checked
- 2026-10-26: a test sheet rendered in a browser and read back with a real decoder (pyzbar): all 3 codes decode as EAN-13, at print and screen resolution. `design/labels/test-labels-decoded.png`.

## Done when
- [x] Built (⚠ NOT TESTED on the phone)
- [x] Phone: More → Print labels → Print or save as PDF → open the PDF; scan one label from the screen / paper with Scan to sell → it sells that product (tested 2026-11-12)
- [ ] Phone: a printed label still scans after taping it to a product

## Links
[[Snap to identify]] (for items that can't carry a sticker) · [[Feedback 2026-10-24]]

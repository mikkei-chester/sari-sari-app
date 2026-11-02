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
- [x] Edit / delete an existing product (delete = archive, can bring back)

## 2026-11-02: in 3 steps, with a draft
Mikkei: adding an item was overwhelming, and taking the photo and the Snap photos separately every time was tiring. Picked "camera first, 3 pages" ([[iOS principles, not the iOS look]]).
- [x] Step 1 Find it: the barcode camera runs right on the page (or type the code + Use). A barcode already in the store → "Already in your store" + Open it. "No barcode? Use Snap photos", or "Also add Snap photos" with a barcode (both).
- [x] The first Snap photo is copied as the product photo (`copyPhotoFile`), so one camera round is enough.
- [x] Step 2 Name and price (+ puhunan, pack helper). Step 3 Category and stock, then Save. Back / Next at the bottom; the phone's Back goes to the page before.
- [x] Draft (`add_draft` in settings) while typing; after the app closed: Continue / Start over (Start over deletes the draft's photos). Discard also deletes the waiting Snap photos now.
- [ ] Tested on the phone
Edit Product stays one page (`ProductForm` without `steps`).

---
status: doing
version: later
---
# Faster item names

## What it does (one sentence)
Sarry fills in or suggests an item's name when you add it, so you mostly type only the price.

## Why the store needs it
Typing names is the part of adding items that takes the most time (Mikkei, 2026-12-20). Today a scan fills in only the barcode number.

## Ideas, in Claude's suggested order
1. **Name from the barcode.** A product list inside the app, so it works offline. Source to try: Open Food Facts (free, made by volunteers).
2. ✓ Built 2026-12-20 ([[Name suggestions - own items first, offline]]). **Suggestions while typing.** From the store's own items and the Essentials list (`src/essentials.ts`), shown as buttons. Same day: 428 more common names, written from memory and not checked against packs (`MORE_NAMES`, suggestions only, not on the Essentials screen).
3. ✓ Built 2026-12-20. **Copy a similar item.** "Add another flavor or size" on a product's page (under Similar items). Copied: name, category, prices, pack, alert level, count the stock or not. Not copied: barcode, photos, stock, other names.
4. **Read the words on the pack** (Google ML Kit). Words become buttons to tap; never saved by itself.
5. **Name later.** Photo and price now, names when the store is quiet (like [[Price later for products]]).
- Works today: the microphone on the phone's keyboard, if it has one.

## What we found (2026-12-20)
**Open Food Facts**
- It counts 9,678 products tagged Philippines. Open Beauty Facts (soap, shampoo): 467. Open Products Facts: 90.
- Looked at 25 products only: all had a name, and they were sari-sari items (Bear Brand, SkyFlakes, Coke Mismo). The site refused a bigger sample.
- Names are uneven: "lm chicken 55g", "bear brand (w) milk 33g". Some sizes are wrong. So: fill it in, let the owner fix it.
- No prices.
- License ODbL, read 2026-12-20 (Claude's reading, not a lawyer's): a list inside the app is allowed. We keep it as its own file, say it's under the ODbL, credit Open Food Facts in the app and on the store page, and let anyone get our list for free. Sarry's own code and the store's data are not covered by it. https://opendatacommons.org/licenses/odbl/1-0/
- How to get it: they ask to use the full export for an offline list, not thousands of searches. Food: `en.openfoodfacts.org.products.csv.gz`, about 1.6 GB (all countries; we keep only the Philippine names). Soap and shampoo: `en.openbeautyfacts.org.products.csv.gz`, about 21 MB. Needs Mikkei's OK before downloading.
- A list inside the app sends nothing out. Asking the website for each scan would need internet and a change to [[Privacy policy and Data safety]].

**Reading text (ML Kit)**
- About 4 MB per phone type when it's inside the app, and it works offline. The small version needs Google Play services. https://developers.google.com/ml-kit/vision/text-recognition/android
- New library + new Sarry Dev build. Not tested on real packs.
- Later uses: expiry dates, telling lookalikes apart for Snap, supplier receipts ([[Shopping List]]).

## Mikkei's idea (2026-12-20): use the internet when there is some
- With internet: look up only the scanned barcode at Open Food Facts and fill in the name for the owner to fix. Without internet: the suggestions, like now. Adding never waits for it.
- Then the 1.6 GB download isn't needed.
- Needs: an on/off switch, credit in the app, a change to [[Privacy policy and Data safety]] (the barcode number leaves the phone).
- ✓ Built 2026-12-20: [[Names from the barcode - online, only when turned on]]. Tested on Sarry Dev with 3 barcodes and with no connection, not with the camera on real items.

## First step
Check about 20 real barcodes from the store against Open Food Facts. Many found → build 1. Few found → skip it.
Mikkei can't send barcodes now (2026-12-20), so suggestions and copying a similar item came first. Idea: once the real items are in Sarry, count inside the app how many are on the list.

## Done when
- [ ] Barcode check done
- [x] Name suggestions built and tested on Sarry Dev
- [x] Copy a similar item built and tested on Sarry Dev
- [x] Online name lookup built and tested on Sarry Dev
- [ ] Mikkei has used the suggestions and the online names with real items
- [ ] Privacy page and store answers updated with the release ([[Privacy policy and Data safety]])

---
status: done
version: v9
---
# Product Catalogue

## What it does (one sentence)
A screen that shows ALL products as a showcase, e.g. a grid of product cards with photos, instead of only the compact list on Home.

## Why the store needs it
Browsing products should feel nicer and be easier to scan by eye than a long list (Mikkei's idea, 2026-10-20).

## Screens / UI
- Grid (2 columns?) or another layout: **decide with 2 design directions first** ([[Design ownership and process]]).
- Look at the Google Stitch designs and [[Design References]] first (e.g. reference 5 and 6: product cards in a grid with photo, name, price, stock badge, a + button).

## Data it reads or writes
- `products` (no new tables expected).

## Done when
- [x] 2 directions shown, Mikkei picks: **big photo cards, 2 per row**; opened from Home "See all ›" + a Fast Operations tile ("Products", took Essentials' spot — Essentials is still in More); camera button on cards without a photo
- [x] Catalogue screen built: `/catalogue` (`src/app/catalogue.tsx`): search, chips (All, Low stock, categories), square photo cards (stock badge in the corner, initials + "Take photo" when there's no photo → `setProductPhoto`), name, green price, category; tap → product screen; cards fade in. ⚠ NOT TESTED
- [x] Tested on the phone (Mikkei, 2026-10-20: "all good")

## Notes / links
- Comes AFTER fixing the UI ([[Roadmap]] → "Next session").

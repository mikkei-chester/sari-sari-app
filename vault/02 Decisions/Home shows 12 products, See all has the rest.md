---
date: 2026-11-01
---
# Home shows 12 products, See all has the rest

## Question
With 500 test products Home was laggy, scrolling far took time, and the biggest utang card was buried. Mikkei also doesn't want everything on Home.

## Options
1. Tune the list only: helps speed a little, keeps a very long Home and a buried utang card.
2. Move only the utang card up: selling starts lower on the screen, and the lag stays.
3. Show more with a button on Home: Home still grows long.
4. FlashList: faster long lists, but a new library, and it doesn't fix a too-long Home. Kept for later if the real APK needs it.
5. **Home shows 12, See all has the rest.**

## Decision
Option 5, Claude's call as Mikkei asked. Best sellers first unless A–Z was chosen. Search still finds everything. See all keeps the chip that's on. The utang card comes right after the list, not above it, so selling stays first. Catalogue built for long lists (`memo`, batches), icons worked out once (`src/svgCache.ts`).

## Why
Most sales come from a few products, and Home is for today's work. Showing fewer cards fixes lag and the buried card together, with nothing lost: every product is one tap away. A product past the first 12 can't be sold in one tap from Home, so it's found by search, barcode or See all.

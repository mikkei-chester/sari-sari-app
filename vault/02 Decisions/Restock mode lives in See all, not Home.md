---
date: 2026-11-06
---
# Restock mode lives in See all, not Home

## Question
Mikkei wants restocking to feel like going to the real products and watching the numbers roll, not a separate popup list. Home shows only 12 products ([[Home shows 12 products, See all has the rest]]). Where does that restock mode go?

## Options
1. **On Home's cards.** Misses every product outside the top 12, and tapping a card sells 1 there, so a mode switch risks selling by mistake while restocking (or the reverse).
2. **In See all (the catalogue).** Has every product, search and chips, and is built for long lists.
3. **Keep only the picker popup**, just polish it (done today, see [[Restock picker - quieter, keep every chip]]).
4. **Live writes** (each tap changes real stock) vs **preview, then save once**.

## Decision
Option 2, with a preview roll and one save at the end. The picker stays for quick restocks from Low stock and the product page. Claude's call (Mikkei: "your call, what's best"). Not built yet: planned for its own session after the 1.7.0 test pass. Plan in [[Restock mode in See all]].

## Why
Every product is reachable there, and selling on Home stays 1 tap and safe. A preview with one save keeps real stock safe from wrong taps or a closed app, and reuses the draft and UNDO we already have.

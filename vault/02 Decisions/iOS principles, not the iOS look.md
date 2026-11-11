---
date: 2026-11-02
status: decided
---
# iOS principles, not the iOS look

## Question
Mikkei: should Sarry adopt "a bit of iOS style" so screens feel simpler and don't overload store owners? (References 9 and 10 in [[Design References]].)

## Options
- A: Copy the iOS look (back chevrons, small grey labels, hairlines, action sheets).
- B: Keep Sarry's look and borrow the principles that make those screens calm.

## Decision
B. Borrow: one big number per screen, grouped lists of rows instead of many cards, show less first (details behind a row or a sheet), quick pages that slide. Keep: big text, Material icons for actions, Sarry's colors.

Picked with it on 2026-11-02 (all option A):
- Add Item: camera first, 3 pages (barcode or Snap or both; the first Snap photo is the product photo). Not built yet.
- Product screen: big price + one list of rows. Built.
- Streak: week row + filling dots, number counts up. Built.
- Motion: pages slide from the right; Add / Edit save in the background (`src/pendingSave.ts`). Built.

## Why
Most owners use Android phones, and many are older: the iOS details read small and foreign there. What makes the references calm is the hierarchy (one job per screen), not the platform style.

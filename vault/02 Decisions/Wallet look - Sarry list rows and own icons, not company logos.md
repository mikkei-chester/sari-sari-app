---
date: 2026-11-06
---
# Wallet look - Sarry list rows and own icons, not company logos

## Question
How should GCash, Maya, Globe, Smart and DITO look on the GCash & load screen: unique and alive, yet uniform with Sarry? And can we use the companies' real logos?

## Options
- **Look:** (A) tinted cards with a color rail, (B) passbook and SIM-shaped "objects", (C) one row per wallet, (D) compact cards with a gauge rail, then the ledger, then Sarry's `Card` + `ListRow`.
- **Icons:** the real logos, our own solid colored badges, or our own Sarry cartoons in a tinted circle.
- **Unset wallet:** an outlined "+ Set balance" button on each card, or a quiet "Not set" on the row.

## Decision
- Sarry's own list style: a `Card` of `ListRow`s (new optional `leading` slot), balance on the right, chevron. Only exceptions stand out: Low = orange amount and "Low: under ₱500"; Not set = quiet grey text, the whole row is the button.
- Own icons: five Sarry cartoons (coin, wallet with a bill, globe, SIM card, tower) in a soft tinted circle, with a new blue color token. Color AND drawing tell the wallets apart, and the name is always written.
- **No real logos.** They are trademarks, and the APK is going on a website for other store owners, where it would look like those companies endorse Sarry (same rule as the product logos in `assets/imgs/sarry-cartoon-assets/products/`).
- No gauge rail (tried, removed: its scale was invented), no per-card tints (they made everything equally loud).

## Why
- Balances are compared: right-aligned numbers scan faster than a grid of cards.
- Uniform with every other list, so nothing new to learn; a repeated blue button looked like nagging ("sitting menacingly").
- Mockups: the artifact canvas "Sarry wallet cards" (4 directions) and Mikkei's Manus recreation `assets/stuff/index.html`.

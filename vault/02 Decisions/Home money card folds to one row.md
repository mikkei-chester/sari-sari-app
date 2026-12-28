---
date: 2026-12-19
---
# Home money card folds to one row

## Question
Home showed no product without scrolling (P1 in [[Sarry Audit 2026-12-19]]). How do products get room, with nothing removed?

## Options
- **A.** Same order, everything slimmer (only the tops of the first products show)
- **B.** The money card folds to one row; tap for the full card

## Decision
B (Mikkei: "Fold the money card").

## How
- Folded (the default): Cash, Sales, Utang, eye (Hide) and an arrow. Remembered in the setting `home_money_open` ("1" = open).
- Still shown while folded: "due" badge on Utang, the goal as a thin bar, the wallets line only when a wallet is low (`hasLowWallet`).
- One extra tap now: wallets, Drawer count, items sold, the goal in numbers.
- The logo header is part of the list, so it slides away. The greeting is slimmer; Close the day is one row (its second line is gone).
- A thin fixed mark (`topMark`) replaces the header for the first-time tour; the bell stop scrolls up.

## Why
Home is for selling first. At Normal text a full product row shows on Mikkei's phone, even after 5 PM with the Close the day card.

## Known limits
- After 5 PM, right after a sale, the Undo bar covers the price line of that first row.
- Extra large shows only the tops of the first cards.

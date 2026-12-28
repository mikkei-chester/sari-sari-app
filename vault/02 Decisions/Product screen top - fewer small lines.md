---
date: 2026-12-20
status: decided
---
# Product screen top - fewer small lines

## Question
Under the price there are up to 5 lines, 4 of them small and grey (puhunan, price changes, barcode, Snap). Mikkei: too many, someone could barely read them. The name also shows twice (header and under the photo). The rows with icons below stay: Mikkei likes them.

## Options (picture: `design/references/app/product-top-a-b.png`)
In both: only name, price and stock stay at the top, the header shows no name, and the small lines become a **Details** card with bigger words (Puhunan, Price changes, Barcode, Snap).
- **A: side by side.** Small photo left; name, price and stock right. Sell moves up.
- **B: big photo.** Centered like now.

Expiry stays at the top when something is expired or close to it. Puhunan and price changes stay hidden in Simple mode.

## Decision
**A, side by side** (Mikkei, 2026-12-20). Built and tested on Sarry Dev the same day.

- Details rows: Category, Puhunan (or "Add it ›", opens Edit), Tubo each (or "You lose on each" in red), Price changes "See ›", Next to expire, Barcode, Snap. A row shows only when there is something to say.
- A long price gets smaller to stay on one line (`Money fit`).

## Why
Name, price and stock are what you look for at the counter. Sell sits higher, and the rest is still there in bigger words.

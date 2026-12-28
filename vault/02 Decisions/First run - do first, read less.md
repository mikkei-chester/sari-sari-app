---
date: 2026-11-03
status: decided
---
# First run: do first, read less

## Question
Mikkei asked for a walkthrough of a new install and what to simplify. Traced in code: 4 welcome steps + a 7-stop tour of empty things (₱0, no products) + "No products yet. Tap Add." with no button = about 18 taps and 12 screens of reading before the first sale.

## Options
- Keep it, polish the words.
- Cut the reading, put the first real action up front (picked: "those necessary fixes go ahead").

## Decision
- Welcome = 2 steps. 1: store name, **What do you need?** Just selling (Simple mode on) / Everything, and plain words on the data ("No account and no internet… a lost phone loses the store too: back it up"), I have a backup file. 2: **Add what you sell**: Scan your first item (→ Add) / Pick from common items (→ Essentials) / Later, with the 3 "how selling works" lines under them.
- The language step is gone from Welcome (Tagalog / Bisaya aren't translated; still in Settings). The PIN step is gone from Welcome (still in Settings and the setup checklist).
- Empty Home: an `EmptyState` with the same two buttons (EmptyState got `secondLabel` / `onSecond`).
- The first tour (`tour_done` never set) waits for 1 product and has 4 stops: products, scan, tiles, done. Settings → Take the tour (`tour_done` = "0") still shows all 7.
- About 8 taps to the first sale instead of about 18.

- **Changed 2026-11-15:** the setup's Later / Skip (no first item yet) saves `tour_offer_pending` = "1", so Home offers the tour once right away even with an empty store (Mikkei: why no Sarry after Later?). The offer is still a question, and its Later sets `tour_done`. Scan first / Common items still wait for the first product.

Not done yet (polish, later): one name for scanning ("Fast Sell" tile vs Scan tab vs the find-by-barcode button by search), the setup checklist down to 4 core steps, hiding the chip row on an empty Home.

## Why
New owners learn by doing. Explaining empty screens and asking about a PIN before there's anything to protect was reading, not doing. Simple mode exists for the parents, so asking once at the start beats a hidden switch. Saying where the data lives is the honest part of "everything stays on this phone".

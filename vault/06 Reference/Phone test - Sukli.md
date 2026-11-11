---
date: 2026-11-10
status: todo
---
# Phone test - Sukli (change calculator)

Uncommitted changes on feature/1.8. Test on Sarry Dev with `npx expo start`.

## 0. First
- [ ] **now** Full reload in Expo Go first (shake the phone → Reload). The receipts table got a new column (cash_given), so the app must start with it. If it opens with no error, go on.

## 1. Cash on a sale
- [ ] **now** Sell an item (₱63), pay Cash, open the receipt, tap the ₱100 chip → Sukli shows ₱37 change, no "Kulang".
- [ ] **now** Tap Other, type 150 → Sukli shows ₱87 change. Type 1,000 → it reads 1,000 (not 1).
- [ ] **now** Tap Other → the keyboard opens and the receipt moves up: the typing box, the Sukli answer and Done are all visible. Tap Done once while typing → it closes (not just the keyboard). Drag the receipt → the keyboard goes away.
- [ ] **now** Tap Sakto (exact) → "Exact amount: no change." shows.
- [ ] **now** Tap Other, type 50 for a ₱63 total → "Kulang" shows, no change amount.

## 2. Method and saving
- [ ] **now** Enter ₱100 cash, then tap GCash → the cash amount is gone, the GCash QR shows. Go back to Cash later: no old amount is kept.
- [ ] **now** Enter ₱100 cash, tap Done, open Receipts → Cash ₱100 and Change ₱37 lines still show.
- [ ] **now** Same receipt in Receipts → Share → the message has "Cash: ₱100" and "Change: ₱37" lines.
- [ ] **now** A GCash receipt → Share → no Cash or Change lines in the message.
- [ ] **now** Receipt with no cash entered → Receipts and Share show no Cash or Change lines.

## 3. Language
- [ ] **now** English: Sukli box says Customer gave, Sakto, Other, Sukli, Kulang. Receipts says Cash and Change.
- [ ] **now** Tagalog/Bisaya: the Sukli box shows the English (Taglish) words. That is expected, since missing words fall back to English. No raw key names like `sukli.gave`.

## 4. Counter Mode
- [ ] **now** Items about ₱63, Cash, tap "Sukli ›", ₱100, Next customer → the receipt opens already showing ₱100 and Sukli ₱37.
- [ ] **now** More → Receipts → that receipt → Cash ₱100, Change ₱37; Share includes both.
- [ ] **now** Sukli › Other 150, close, reopen → 150 is still in the Other box. Add an item → change recomputes on the new total.
- [ ] **now** Enter an amount, then add items until it no longer covers the total → Next customer → the receipt has no saved cash.
- [ ] **now** Sukli › ₱100, close, switch to GCash, Next customer → no Cash line in Receipts.
- [ ] **now** On a fresh receipt with cash entered: GCash, then back to Cash → the calculator is empty, and Receipts shows no cash.
- [ ] **now** Sukli › ₱100, Exit → Sold as Cash → Receipts shows Cash ₱100 and Change.

## 6. Close the day
- [ ] **now** Make 2 cash receipts with Sukli (₱100 for ₱63, ₱50 for ₱50) and 1 without → Report → Show details: under "In the drawer" two muted lines, handed over ₱150, sukli ₱37, both "(2 of 3 receipts)".
- [ ] **now** Close the day sheet: the same two lines sit under the yellow box, and "Should have" does not change when they appear.
- [ ] **now** A day with no Sukli entered at all: the lines are not there. A GCash receipt or a voided receipt is not counted.
- [ ] **now** Close the day, then More → Closing history → tap that day: the two lines show under Cash sales and the drawer difference is the same as before.

## 5. Home Sukli
- [ ] **now** On Home tap a card (Coke ₱20) once: the Last sale bar shows "Sukli ›". A plain sale needs no extra tap.
- [ ] **now** Tap 3 cards, then "Sukli ›": the sheet total is the whole running total, not the last item. ₱100 → right change.
- [ ] **now** Enter ₱100 and tap Done → More → Receipts shows one receipt with those items, Cash ₱100 and Change. Without an amount, Done saves no receipt.
- [ ] **now** Open Sukli, enter an amount, close with the handle (not Done): nothing saved, sales stay as before. Tap Undo after: stock comes back.

---
status: doing
version: later
---
# Sukli next steps

Three gaps left after [[Change calculator (sukli)]] saved `receipts.cash_given` (2026-11-10). Each part has two directions; Mikkei picks one per part before anything is built. Rules kept in every direction: selling stays 1 tap, no emojis, quick motion, cartoon icons for things ([[Icon rule - cartoon names a thing, mark does an action]]).

Sizes: S = under 100 lines, M = 100 to 300, L = more.

## 1. Home tap-to-sell has no Sukli and no receipt  (DONE: Direction A built 2026-11-10 with step 2, not tested on the phone)

**Today.** Tap a card on Home → `handleSell` (`src/app/(tabs)/index.tsx`, about line 1408): the stock on the card drops at once, then `sell()` (`src/db.ts`, line 698) writes ONE `sales` row with `receipt_id = NULL` and `method = 'cash'`. The Sold toast shows UNDO and, from the 2nd tap within `RUNNING_MS`, a running total ("₱45 total · Sold 1 × Coke", `withRunningTotal`). `LastSaleBar` floats above the tab bar for 8 s. There is no `receipts` row, so there is nowhere to save `cash_given`, and the drawer counts these sales as cash by their `method`. Gap first noted in [[Sarry Audit 2026-11-02]] ("Sukli errors", suggested fix S).

**Direction A: Sukli link on the Last sale bar (helper only, nothing new saved).**
```
| Last sale: 1 x Coke  ₱20   Sukli ›  UNDO  x |   <- LastSaleBar, 8 s
```
1. Sell as today (1 tap). 2. If the customer hands a bill, tap **Sukli ›** on the bar (the toast is too short-lived; the bar stays 8 s and is already in the thumb zone). 3. A `Sheet` opens with `ChangeCalculator` for the **running total** (the whole customer, not only the last item) and a Done button; the sheet closes at once.
- Saved: nothing new. Optional step 2: when an amount is entered, group the running sale ids into a receipt (`saveReceipt(ids, "cash")` + `setReceiptCashGiven`) so the drawer check can use it later.
- Tradeoffs: smallest change, zero cost on the 1-tap path, matches the Counter Mode "Sukli ›" pill people already know. Without step 2, Home sukli never reaches the Close the day check. The bar vanishes after 8 s: the owner must tap before it goes (fine at a counter; the customer is standing there).
- Size: **S** (index.tsx: keep the running sale ids in `runningRef`, one Sheet, `LastSaleBar` gets an `onSukli` prop; `en.ts` 2 to 3 keys). Step 2 adds about 20 lines, no schema change.

**Direction B: the running total becomes a thin "this customer" bar with Sukli and Done.**
```
| ₱45 · 3 items            Sukli ›   Done |   <- appears from the 2nd tap, sits on LastSaleBar's spot
```
1. First tap sells as today (no bar yet). 2. From the 2nd tap within `RUNNING_MS`, the toast's running total moves into a bar that stays until **Done**, a 30 s pause, or UNDO. 3. **Sukli ›** opens the same calculator sheet; **Done** (or the pause) saves a receipt for those sales (`saveReceipt`, `cash_given` if entered) and clears the bar.
- Saved: a `receipts` row for every multi-item Home customer, with `cash_given` when Sukli was used. Home sales start showing in More → Receipts and in the Close the day check.
- Tradeoffs: gives Home what Scan to sell has (grouping, receipt, sukli) without a basket screen, and feeds part 2. More state on an already big screen (index.tsx is 2,700 lines), one more thing to look at while selling fast, and single-item sales still have no receipt unless the bar also shows for one item (then it competes with LastSaleBar). Needs a decision on what "Done" means when the owner just keeps tapping for the next customer (the pause rule does it silently).
- Size: **M** (new `src/components/HomeCustomerBar.tsx`, index.tsx wiring, `en.ts`; db reuses `saveReceipt` / `setReceiptCashGiven`).

Both directions add zero taps to a plain sale. A owners who never need sukli see one extra word on the bar; B owners see a new bar from the 2nd item.

## 2. Drawer check at Close the day

**DONE 2026-11-10 (Direction A, not tested on the phone): `getDaySukliSummary` in db.ts; lines in today.tsx and closings.tsx.**

**Today.** `getSalesTotals(db, 1).cashExpected` (`src/db.ts`, about line 1389) = all sales − put on utang − GCash − Maya + utang paid in cash − expenses from the drawer + what services did to the drawer. `today.tsx` `handleSaveClose` (line 248) saves it with `saveDrawerCount(expected, startingChange, counted)`; the difference is `counted − startingChange − expected`. "Show details" (today.tsx line 595) and the Closing History popup (`getDayDrawerBreakdown`, db.ts line 1710) list the same pieces. `cash_given` is never read anywhere in this path.

**What saving cash_given and change lets us show.** For the receipts that have it: how much customers handed over, how much sukli went back, how many of today's cash receipts recorded sukli ("12 of 40"), and, when the drawer is short, which single receipt's change matches the gap (the classic "gave sukli twice" or "forgot the sukli" mistake). It never changes `expected`: the net cash is the same whether sukli was recorded or not.

**Direction A: two quiet lines under Cash sales.**
```
Cash sales                       ₱3,420
   Customers handed over         ₱4,600   <- textMuted, only when some receipts have cash_given
   Sukli given back              ₱1,180   (12 of 40 receipts)
```
In Show details, the Close sheet's `expectBox`, and the Closing History popup. Honest wording: "(12 of 40 receipts)" says the rest is unknown.
- Tradeoffs: tiny, reads like the rest of the Line list, teaches nothing wrong. Does not help find a short drawer by itself.
- Size: **S** (one query `getDayCashGiven(db, day)` in db.ts, 2 `Line`s in today.tsx and closings.tsx, `en.ts`).

**Direction B: "Find the gap" after a short or over close.**
```
Short by ₱37
  Sarry: one receipt had ₱37 sukli at 2:15 PM (R-000412, Coke + Skyflakes). Given twice?
  [ Open receipt ]      [ It's fine ]
```
On the shutter result (`DayClosedShutter`) and in the Closing History popup: when `difference` is not 0, look for today's receipts whose change equals the gap (±₱1), or whose `cash_given` equals the gap (a bill kept outside the drawer). Show up to 3 matches with time and items; tap opens Receipts filtered to that receipt. Also say how many sales had no sukli record ("28 Home sales, no sukli saved") so a miss there is not blamed on a receipt.
- Tradeoffs: this is the moment the owner actually wants help, and it turns the saved sukli into an answer, not a statistic. More code, more words to get right, and it is only as good as the number of receipts with `cash_given` (part 1 feeds it). Needs a Receipts filter by id or a new "receipt detail" route.
- Size: **M** (db query `findReceiptsMatchingGap(day, gap)`, a small card in `DayClosedShutter` and `closings.tsx`, `en.ts`).

**Edge cases (for either direction).**
- Receipts without `cash_given` (today: every Home sale, every Counter Mode sale before the Sukli pill was used, every receipt where Sakto was tapped): totals are partial. Always show "of N receipts"; never let `expected` depend on it.
- GCash / Maya: `changeReceiptMethod` clears `cash_given` (db.ts line 2824), good. But a customer who pays ₱100 by GCash for a ₱80 basket and takes ₱20 cash takes cash OUT of the drawer, and nothing records it today. Out of scope here; note it in [[GCash and load services]].
- Refunds / voids: `voidReceipt` (db.ts line 2904) deletes the receipt, so its `cash_given` goes too (right). `undoSale` on a Home sale has no receipt to clean. A void AFTER the day was closed does not change the stored `expected` in `drawer_counts`, but the history popup recomputes live, so the two can disagree by that receipt. Say "as closed" vs "now" if it matters, or leave it.
- Utang payments received in cash: `addPayment` (db.ts line 1252) has no `cash_given`. A ₱500 bill for a ₱300 bayad gives ₱200 sukli that no screen records. Either add `cash_given` to `utang_payments` later (then the [[Bawas Utang receipt]] can show it) or accept the hole and label it.
- Partial utang (part 3): if the cash part is saved as a payment row and the whole basket as utang, "Utang paid in cash" grows by the cash part; if the utang entry is only the remainder, "Cash sales" grows instead. Both end at the same `expected`, but the lines read differently. Pick in part 3 first.

## 3. Utang partial payment (part cash, part utang on one sale)

**Today.** Scan to sell: `putOnUtang` (`src/app/sell.tsx`, line 835) saves the receipt with `customer_id` (`saveReceipt(ids, "cash", customer.id)`) and ONE `utang_entries` row for the whole total (`addUtangEntry(..., fromSale = true, receiptId)`). All or nothing. Workarounds the owner has: put the whole basket on utang, then open the customer and tap **Bayad** for the cash part (2 screens, about 6 taps; the drawer math ends right because `putOnUtang` subtracts the total and `paymentsCash` adds the cash back), or finish the paid items with Done and start a second basket for the utang items (splits by item, not by amount). Counter Mode has no utang at all, by design. `undoSale` refuses a sale on utang (db.ts line 899); `voidReceipt` deletes the entry but keeps any payment ([[Sarry Audit 2026-11-02]] risk 6).

**Direction A: "Paid now" box inside the Whose utang picker.**
```
Whose utang? ₱120
  [ Ana ]  [ Ben ]  ...
  Paid now  ₱ [    0 ]   ₱20  ₱50  ₱100  Half       <- AmountChips, default 0
  Ana will owe ₱70
  [ Put ₱70 on Ana's utang ]
```
1. Tap Utang as today. 2. Pick the customer. 3. Optional: tap a chip or type what they paid now (default 0 keeps the old 2-tap flow). 4. Save.
- Saved (pick one, see question 2): either one utang entry for the remainder (₱70, description "Coke, Skyflakes (paid ₱50 now)"), or the full entry (₱120) plus an `utang_payments` row (₱50, cash) in the same transaction. The receipt keeps `customer_id`; the receipt sheet's Sukli works on the cash part only.
- Tradeoffs: lives where utang already happens, no new screen, default 0 adds no taps. Only Scan to sell gets it (Counter Mode stays cash-only).
- Size: **S to M** (sell.tsx picker: one `Input` + `AmountChips`, the save; `en.ts`; db: a `putOnUtangWithCash` helper that wraps the two writes in `runInTransaction`).

**Direction B: "Utang" as a 4th payment chip on the receipt.**
```
Paid by:  [ Cash ]  [ GCash ]  [ Maya ]  [ Utang ]
  Utang -> Who? (picker)  then:   Cash now ₱ [ 50 ]   Utang ₱70   (Sukli chips use ₱50)
```
1. Done as today, the receipt opens. 2. Tap **Utang**, pick who, type the cash part (default 0 = all on utang). 3. Done.
- Saved: like A, plus the receipt's `method` for the cash part; `cash_given` is read against the cash part.
- Tradeoffs: one place for every way to pay, and later Counter Mode could reuse it (if the store ever wants utang there). Bigger change, moves "Put on utang" from the basket to the receipt (the Utang button on the basket would then open the receipt), and touches `ReceiptModal.tsx`, which is being edited now. Over-limit warning (`isOverLimit`) must move too.
- Size: **M to L**.

**Questions Mikkei must answer before building** (write the answers in [[Store answers 2026-11-03]] or a new Store answers note):
1. How often does part-cash, part-utang happen at the counter: daily, weekly, or almost never compared with "whole basket on utang"?
2. In the notebook today, how is it written: "Ana ₱70" (only the remainder), or "Ana ₱120, bayad ₱50" (both)? This decides one row vs two rows, and how the customer's history should read.
3. Is the cash part ever paid by GCash or Maya instead of cash?
4. Does a helper in Counter Mode ever give utang, or is utang always the owner's call (so Counter Mode stays cash-only)?
5. When a customer pays utang (Bayad) with a big bill, do they usually need sukli, and does the owner want that written down (adds `cash_given` to payments too)?

## Recommendation
Build **part 1, Direction A** first: it is the most-used sell path, S-sized, touches only index.tsx / LastSaleBar / en.ts (not the files being edited today), and its optional step 2 quietly fills `cash_given` for Home sales. Then **part 2, Direction A** (two lines, S) shows the saved sukli at closing; Direction B waits until enough receipts carry `cash_given` to be useful. Part 3 waits for the five answers; its drawer wording depends on them.

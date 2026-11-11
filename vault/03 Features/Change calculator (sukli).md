---
status: done
version: 1.2
---
# Change calculator (sukli)

Idea #1 from [[Future features]]. After a **cash** sale, the receipt asks "Customer gave": Sakto · ₱20 … ₱1k · Other. Tap one → **Sukli ₱37** + the bills/coins to give (₱20 ₱10 ₱5 ₱1 ₱1). Too little → **Kulang ₱13** in red. Look: [[Sukli look - chips row]].

Code: `src/components/ChangeCalculator.tsx` (`splitIntoBills` = greedy: biggest bill that fits, again and again). Used in `src/app/sell.tsx` (receipt, cash only).

## Done when
- [x] Receipt shows the chips for cash sales (only bills ≥ the total)
- [x] Sukli + which bills; Kulang when short; Other = type an amount
- [x] Tested on the phone (light + dark) (tested 2026-11-12)
- [x] Same box in Counter Mode (step 2): a "Sukli ›" pill on the green total (cash only) → a sheet with the calculator + Next customer

- [x] 2026-11-10: the cash given is saved on the receipt (`receipts.cash_given`, new column, migration in `db.ts`). The receipt sheet in More → Receipts and the Share text show "Cash ₱500 / Change ₱437" when it was entered. Cleared if the payment is changed to GCash / Maya. Not tested on the phone.
- [x] 2026-11-10: Counter Mode's "Sukli ›" pill now saves too. The amount waits in `CounterMode` state (`sukliGiven`), and `handleNext` writes it with `setReceiptCashGiven` right after `saveReceipt` gives the id. Only for Cash, and only if it covers the total (if more items were added after typing, the old amount is dropped, not saved wrong). The receipt after Next customer starts with the same amount (`ReceiptModal` `startCashGiven`, `ChangeCalculator` `initialGiven`). Not tested on the phone.- [ ] Later idea: use cash given and change in the Close the day drawer check.

## Gap found (audit 2026-11-02)
- Home's tap-to-sell (no receipt) has no sukli helper. [[Sarry Audit 2026-11-02]].

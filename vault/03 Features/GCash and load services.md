---
status: doing
version: 1.8
---
# GCash and load services

## Why it matters
Mikkei's store does GCash / Maya cash-in and cash-out and sells e-load ([[Store answers 2026-11-03]]). Sarry had nothing for it, so after a few cash-outs the drawer count looked short, and the service earnings were invisible.

## How the money moves (fee paid in cash)
| Kind | Drawer | Wallet | Earned |
|---|---|---|---|
| Cash-in | + amount + fee | − amount | fee |
| Cash-out | − (amount − fee) | + amount | fee |
| Load | + amount + markup | − amount (load wallet) | markup |
Code: `src/services.ts` (`feeFor`, `moneyMoves`), db `services` table (`drawer_change`, `wallet_change` saved), `addService`, `deleteService`. Picks: [[GCash and load - quick sheet]].

## Done when
**Step 1: record (2026-11-03)**
- [x] Quick amount chips (₱100 / 200 / 500 / 1,000; load ₱10 / 20 / 50 / 100) (2026-11-04)
- [x] "GCash & load" tile (in the More sheet for now) opens a quick sheet: Cash-in / Cash-out / Load, GCash / Maya, amount, fee
- [x] Fee fills in from the rule (₱10 per ₱500 or part, "Change" saves a new rule); load remembers the last markup
- [x] Shows "Take ₱510 cash / Give ₱490 cash", the wallet move and "You earn" before Save; Undo after
- [x] Drawer (Cash in the drawer, Close the day) includes services; Report: "GCash & load: N done +₱X", detail lines; net tubo includes the fees
- [ ] Tested on the phone

**Step 2: wallet balances**
- [ ] Set each wallet's balance (GCash, Maya, load); services move it; warn when low

**Step 3: history**
- [x] History screen `/services` (Today / 7 / 30 days, earned + drawer totals), delete with the owner PIN; from the sheet's "History ›" and the Report card (2026-11-04). In the daily export (2026-11-03).
- [ ] Also listed in Transactions

## Open
- The tile is in the More sheet: Home shows 5 tiles + More. Ask Mikkei whether it should replace one on Home.
- Fee paid by GCash instead of cash (the customer sends amount + fee): not handled yet.

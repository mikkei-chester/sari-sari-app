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
- [x] Tested on the phone (tested 2026-11-12)

**Step 2: wallet balances** (built 2026-11-05, ⚠ not tested)
- [x] Load can come from GCash, Maya or the load SIM (the last one used is remembered: setting `load_wallet`); the GCash helper's Load uses the wallet of the notification (Mikkei: "your call" on where load comes from)
- [x] `wallets` table (balance typed + when); `getWalletBalances` = typed + services + GCash/Maya sales + GCash/Maya bayad since then (checked on a test database: 1,000 − 500 + 300 + 30 + 200 = 1,030)
- [x] GCash & load history: 3 wallet cards (tap = type the real balance; orange "Low" under ₱500, load SIM under ₱100)
- [x] The sheet (changed 2026-11-05 after Mikkei: "cash in 500, it doesn't warn"): always "GCash ₱1,000 → ₱500 after this"; orange "running low" under ₱500 (load SIM ₱100, `walletLowAt`); red "Not enough" below 0. Was: only a warning when the amount was bigger than the whole balance; "Not enough? GCash has only ₱600" (a warning, not a block); "Set what GCash has" link when never set
- [x] Guard (2026-11-05, Mikkei: "it doesn't reflect... I didn't set the balance or 0, it just goes"): cash-in / load from a wallet never set shows "What GCash has now" right in the sheet, and Save shakes it until it's filled (once); not enough → Save doesn't save ("Not saved: GCash has only ₱300") + "GCash has more? Update the balance". The wallets table makes itself if missing (no reload needed after an update).
- [x] Easy to see (Mikkei, 2026-11-05: "so the wallet????"): Home money card line "GCash ₱1,500 · Load SIM ₱80 (low)" (hidden with Hide, tap → wallets), More → Money → Wallets, Report card "Wallets" (`WalletLine`); and a Wallets tile next to GCash & load in Home's More sheet (Mikkei looked there: two different "More"s), subtitle "GCash ₱1,500"
- [x] Tested on the phone (tested 2026-11-12)

**Step 3: history**
- [x] History screen `/services` (Today / 7 / 30 days, earned + drawer totals), delete with the owner PIN; from the sheet's "History ›" and the Report card (2026-11-04). In the daily export (2026-11-03).
- [ ] Also listed in Transactions

**Step 4: GCash helper (2026-11-05)**: Sarry reads GCash / Maya notifications on this phone ([[Payment check with a provider device]] update)
- [x] Our own native module `modules/sarry-wallet-watch` (Kotlin NotificationListenerService; keeps only apps with "gcash" / "maya" in their id; queue in SharedPreferences, so ones that arrive while Sarry is closed wait)
- [x] `src/walletWatch.ts`: access check, open Android's Notification access, take waiting ones, live event; `parseWalletNote` (amount, received / sent / load, Ref. No.); tested on 8 made-up samples
- [x] Home card (`WalletInbox`): asks once to turn it on (needs GCash on THIS phone); then received → **A sale** (the cash receipt with the same total from the last 30 min becomes GCash / Maya) or **Cash-out**; sent → **Cash-in**; load → **Load** (the GCash & load sheet opens filled in); "Not for the store"
- [x] Settings → GCash helper (on / off + what it needs); Learn Sarry question
- [ ] Mikkei's REAL GCash / Maya notification texts → tune `parseWalletNote`
- [x] New Sarry Dev build + APK (native code), tested on the phone (tested 2026-11-12)

**Step 5: wallet look and SIM providers (2026-11-06)** ([[Load balance per SIM provider]], [[Wallet look - Sarry list rows and own icons, not company logos]])
- [x] Load balance per provider: Globe, Smart, DITO (`load_globe`, `load_smart`, `load_dito`); the old single Load SIM stays while it has a balance
- [x] GCash & load screen: wallets as Sarry `ListRow`s in a `Card` with own cartoon icons (coin, wallet, globe, SIM, tower); Low = orange amount + "Low: under ₱500"; Not set = quiet grey text
- [x] Unused SIMs hidden: they show once set; "+ Add a load SIM" row + picker sheet; the sheet's Load chips follow the same rule with a link
- [x] The whole screen scrolls (wallets + totals are the list header)
- [x] More e-wallets: GoTyme, ShopeePay, Coins.ph, GrabPay (2026-11-06): hidden until set, "+ Add a wallet" row + picker; icons: bank card, shopping bag, stacked coins, map pin. Not for sales "paid by", QR or the notification helper (still GCash / Maya)
- [x] Own-named wallets (2026-11-06): "Other wallet" in the picker, `custom_N` + `wallets.name`, rename from the wallet's balance box. Left: remove a wallet (needs a rule for its old services)
- [x] Tested on the phone (dark + light, Extra large, scroll, set a balance, add a SIM and a wallet, a named wallet + rename, the Load chips) (tested 2026-11-12)

**Step 6: record who it was (2026-12-23, branch `feature/1.11-gcash-details`)** (asked by a store owner, [[Feedback 2026-12-22]]; layout: [[GCash details - behind one line]])
- [x] Cash-in / cash-out: optional Name, Mobile number, Reference no., Note behind "+ Name, number, reference, note"
- [x] Orange warning when the reference was saved before (Save still works)
- [x] History: rows show them; a search box (all dates) once any record has them
- [x] Database code checked on a PC SQLite database from the 1.10 table shape
- [ ] Tested on the phone: old records still there, save with and without details, keyboard covers nothing, search, warning, dark + Extra large
- [ ] Before it ships: the privacy page says GCash records can hold a name and number

## Open
- The tile is in the More sheet: Home shows 5 tiles + More. Ask Mikkei whether it should replace one on Home.
- Fee paid by GCash instead of cash (the customer sends amount + fee): not handled yet.

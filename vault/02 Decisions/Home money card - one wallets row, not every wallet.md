---
date: 2026-11-06
---
# Home money card - one wallets row, not every wallet

## Question
The Home money card showed every wallet ("GCash ₱500 · Maya ₱300 (low) · Globe ₱120 ›"). It wrapped to two lines and competed with the drawer total. What should it show?

## Options
- **A.** One row "Wallets ₱920.00 ›" (total), plus an orange dot and "Maya low" only when a wallet is low. Tap opens the wallets screen.
- **B.** A row of small chips, one per wallet, amber dot on the low one.

## Decision
A. Built as the `compact` prop of `WalletLine`; the Report still shows the full line. "Drawer count" lost its chevron (fewer link-looking things).

## Why
The card is for cash, sales and utang. Wallet balances only matter when one runs low, so the home screen speaks up only then. It also stays the same size with 1 or 5 SIMs. Cost: one extra tap to see per-wallet amounts. If Mikkei checks them from Home all the time, switch to B. See [[Wallet look - Sarry list rows and own icons, not company logos]].

## Follow-up: more wallets (2026-11-06)
Mikkei asked what if a store has more than GCash and Maya. Decision: a short fixed list (GoTyme, ShopeePay, Coins.ph, GrabPay) hidden behind "+ Add a wallet", not typed-in custom names (those would need the name stored in the database; add later if testers ask). The Home total now adds e-wallets only; load credit is not added in. This is why the one-row version was the right call: it stays one line with any number of wallets.

## Follow-up 2: own names (2026-11-06)
Mikkei: "there are more, can I name some?" So the typed-name option was built after all, on top of the fixed four. The name lives in a new `wallets.name` column (not a settings list), because every screen already loads balances, so the name arrives with them and `walletName` stays a simple function. Own-named wallets share one purse icon (name written next to it). Not built: removing a wallet; a wrong name can be renamed.

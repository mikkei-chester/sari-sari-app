---
date: 2026-11-06
---
# Load balance per SIM provider

## Question
Load was one "Load SIM" balance. Mikkei: should each SIM provider (Globe, Smart, DITO...) have its own balance, so the load that sold is taken from the right one?

## Options
1. One load balance, with the provider only tagged on each sale.
2. A separate balance per provider (Globe, Smart, DITO), the old one kept.
3. Look only, providers later.

## Decision
Option 2 (Mikkei picked it). Wallet ids `load_globe`, `load_smart`, `load_dito`; the old `load` stays for old data and shows only while it has a balance. A provider shows on the GCash & load screen and in the sheet's Load chips **only after its balance is set**; one "+ Add a load SIM" row adds one (Mikkei: unused SIMs must not show).

## Why
- No database change: `wallets.wallet` and `services.wallet` are text.
- A store usually holds 1 to 2 SIMs; showing all three as "Not set" was clutter and nagging.
- Smart and TNT, Globe and TM load come from the same retailer balance, so three providers are enough to start. Add more in `LOAD_PROVIDERS` + `walletName` + a cartoon.

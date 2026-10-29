---
date: 2026-10-29
---
# Payment check with a provider device

## Question
Can Sarry check that a GCash / Maya payment really arrived?

## Options
- **A. Check by hand:** look at the GCash app, type the reference no. (what Sarry does now).
- **B. Sarry reads GCash's "You have received ₱…" notification** on the same phone: offline, but needs a native library + new build, only works if GCash is on the Sarry phone, breaks when GCash changes its wording.
- **C. A payment company API** (PayMongo, Xendit): needs a registered business, fees, and a server (against [[Local SQLite, no server]]).
- **D. A payment provider's own device at the counter** (like the box at 7-Eleven that says the amount out loud when the payment goes through).

## Decision
D, Mikkei's pick ("the safest option"). The provider's device does the checking; Sarry keeps showing the amount QR and saving the sale. Not built: Mikkei checks what GCash / Maya offer small stores (device, fees, papers needed) first.

## Why
The money check is done by the bank / e-wallet itself, not guessed by Sarry. No server, no reading other apps' notifications.

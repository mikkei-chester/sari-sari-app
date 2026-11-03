---
date: 2026-11-03
status: decided
---
# GCash and load: quick sheet

## Question
How should cash-in, cash-out and e-load be recorded at the counter?

## Options
- A: a quick sheet from a tile (3 taps + typing).
- B: a full Services screen with today's list and wallet balances.

## Decision (Mikkei, 2026-11-03)
- A, the quick sheet (`ServiceSheet`, its own state like the More sheet).
- Fee: per ₱500 or part (default ₱10, changeable in the sheet).
- Services: GCash and Maya cash-in / cash-out, e-load (no bills payment).
- Wallet balances: yes, with a low warning (step 2).
- Services aren't product sales: "Total sales" stays products only; the drawer and net tubo include them.

## Why
At the counter the fewest taps win. Saving `drawer_change` / `wallet_change` with each service keeps the drawer math a simple sum and makes wallet balances easy next.

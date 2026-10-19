---
status: doing
version: v9
phase: 3
---
# Phase 3: Utang Redesign

## What it does (one sentence)
Customers sorted by how much they owe, the total on top, a big "Bayad" button with partial payments, a history timeline, and old utang highlighted.

## Why the store needs it
Who owes the most, and who hasn't paid for a long time, should be obvious at a glance.

## Screens / UI
- Utang list: total outside at the top, customers sorted by amount owed (biggest first).
- Customer screen: a big **Bayad** button (full or partial, Cash / GCash / Maya), and the history as a timeline.
- Utang **older than 30 days** highlighted, on the list and on the customer screen.

## Data it reads or writes
- `customers`, `utang_entries`, `utang_payments` (no new tables expected). The "oldest unpaid" date is worked out in SQL.

## Done when
- [x] List sorted by amount owed, total at the top (count-up, + "N have owed for more than 30 days"), search, New customer in a Sheet. ⚠ NOT TESTED
- [x] Big Bayad button → a sheet with the amount (partial allowed, "All" fills the balance), Cash/GCash/Maya, Show QR + reference. Add utang is a sheet too (Choose products / type it in). ⚠ NOT TESTED
- [x] Timeline history (day titles, dot + line, time, method badge, Ref. no.). ⚠ NOT TESTED
- [x] Utang older than 30 days highlighted: red border + "30+ days" badge on the list, "Owing since … (N days)" on the customer card, red unpaid lines in the timeline. Payments pay the OLDEST utang first (`findUnpaidEntries` in `src/utang.ts`). ⚠ NOT TESTED
- [ ] Works in dark mode and at Extra large text

## Notes / links
- Builds on [[Utang Tracker]] (partial payments, payment methods and the QR already exist).
- [[Week 2 Plan]] · [[Design Brief]]

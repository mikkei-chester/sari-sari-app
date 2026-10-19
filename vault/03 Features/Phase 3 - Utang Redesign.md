---
status: todo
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
- [ ] List sorted by amount owed, total at the top
- [ ] Big Bayad button → a sheet with the amount (partial allowed), method and reference
- [ ] Timeline history (utang and bayad, with dates)
- [ ] Utang older than 30 days highlighted
- [ ] Works in dark mode and at Extra large text

## Notes / links
- Builds on [[Utang Tracker]] (partial payments, payment methods and the QR already exist).
- [[Week 2 Plan]] · [[Design Brief]]

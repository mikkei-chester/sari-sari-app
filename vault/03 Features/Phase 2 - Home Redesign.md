---
status: doing
version: v9
phase: 2
---
# Phase 2: Home Redesign

## What it does (one sentence)
Home shows today's cash on top, one big Scan/Sell button, and a grid of the actions we use every day.

## Why the store needs it
The things we do 50 times a day should be one tap from Home, not hidden in More.

## Screens / UI
- **Today's cash card** on top (the number counts up; hide money stays).
- **Big Scan / Sell button** = the one main action.
- **Quick actions grid** (icon + label, 48 px+): Add, Restock, Utang, Expenses, Low stock, Report.
- **More** keeps only Settings, Backup and rarely used items (Removed products, Closing history, Essentials, QR, PIN, Export).

## Data it reads or writes
- Nothing new (reads today's totals and the low stock count).

## Done when
- [x] Cash card on top (cash in the drawer counts up, sales + items under it, Hide/Show money button), big Scan to sell button, 6-action grid. ⚠ NOT TESTED
- [x] Restock has its own entry point: Restock tile → `ProductPicker mode="restock"` (no stock limit, loose items hidden) → `restock()` each. ⚠ NOT TESTED
- [x] More trimmed: App (Settings), Data (Backup & restore), Records (Transactions, Insights, Closing history), Products, Helpers. Sales report + Expenses moved to Home. ⚠ NOT TESTED
- [ ] Works in dark mode and at Extra large text (Mikkei checks on the phone)

## Notes / links
- [[Week 2 Plan]] · [[Design Brief]] · [[Bottom tab bar with a Scan button like GCash]]

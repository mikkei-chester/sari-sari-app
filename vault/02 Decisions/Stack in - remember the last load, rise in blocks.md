---
date: 2026-11-18
---
# Stack in: remember the last load, rise in blocks

## Question
Mikkei still sees a "redraw" when a page slides in. What should a page do while it reads the database?

## Options
- **Stack in:** the screen keeps its last load (so it never slides in empty), never shows an empty state before the read is done, and its blocks rise in one after another (top card, then rows) when the page opens.
- **Still pages:** same "never empty" fix, but no content animation, only the page slide.

## Decision
Stack in (Mikkei picked it). Pilot: Transactions. Tools: `rememberScreen` / `peekScreen` (`src/peek.ts`), `stackIn(index)` + `listFade` (`src/motion.ts`).

## Why
- The redraw was a swap: empty list / "No sales yet" / ₱0 → real rows. Drawing the last load first removes the swap; the database read then only changes what really changed.
- The first-ever open still needs ~0.05 s; the rise-in hides that as one movement instead of a pop.
- Updates [[No skeletons - placeholders and measure first]]: still no skeletons.

## Rolled out (2026-11-18)
- `useRemembered(name)` (`src/peek.ts`) on screens with one list: Transactions, Receipts, Closings, Expenses, Utang tab, Removed, Shopping trips, Alerts.
- Screens with several pieces of state only got a `loaded` flag (the empty message waits): Low stock, Labels, Shopping list, Catalogue, Services.
- Not changed: Essentials (a fixed list), Insights / Monthly / Streak (no empty flash seen), product + customer screens (already use `peekProduct` / `peekCustomerScreen`).
- Tabs: Home prefetches Utang / Report / More after its first draw (the first tap was blank for a moment); they load on mount too.
- Money count-ups on pages that open fresh use `rememberAs`, so reopening a page doesn't roll ₱0 → amount again.
- Rule for new screens: never show an EmptyState before the first read is done; rows use `listFade(index + 1)` under a `stackIn(0)` top block.

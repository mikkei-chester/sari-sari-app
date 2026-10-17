---
date: 2026-10-18
status: decided
---
# SQLite before second screen

## The question
Should the Add Product screen be built in memory (`useState`) before connecting SQLite, like the first [[Week 1 Plan]] said?

## Options I considered
- **A: Week plan order.** Add Product as a second screen in memory first. `useState` only lives inside one screen, so sharing the product list between screens needs React Context. That code gets thrown away once SQLite arrives.
- **B: SQLite first.** Do sell/restock in memory on the one list screen, then connect SQLite, then add the second screen. The database becomes the shared place every screen reads from.

## Decision
B: SQLite first.

## Why
No throwaway code. Every screen reads and writes the same database, so the screens don't need to share state with each other.

## When I'd revisit this
If some screen needs to share data that isn't saved in the database (for example a shopping cart for one sale). Then learn React Context.

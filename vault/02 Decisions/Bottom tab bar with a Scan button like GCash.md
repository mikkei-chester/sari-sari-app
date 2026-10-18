---
date: 2026-10-18
status: decided
---
# Bottom tab bar with a Scan button like GCash

## The question
Selling must be one tap away from anywhere. Mikkei: "the Scan feature should be like GCash for easy access".

## Options I considered
- **A: Keep buttons on Home only.** Scan to sell is only reachable from Home.
- **B: A bottom tab bar** (Home · Utang · ⬤ Scan · Report · More) with a big round raised Scan button in the middle, like GCash's QR button and reference-7.

## Decision
B. The 4 tab screens moved into `src/app/(tabs)/` (a route **group**: the brackets don't change addresses, `/customers` is still `/customers`). The middle button is a custom `tabBarButton` that does `router.push("/sell")`; `(tabs)/scan-tab.tsx` only redirects to `/sell` in case it's ever opened. Uses `Tabs` from `expo-router/js-tabs` (the plain `expo-router` `Tabs` is deprecated in SDK 57).

## Why
Scan to sell is now one tap from Home, Utang, Report and More. Detail screens (product, customer, add, sell…) stay in the root Stack and open on top of the tabs.

## When I'd revisit this
If 5 tabs feel crowded, or if Android's back button behaves oddly between tabs.

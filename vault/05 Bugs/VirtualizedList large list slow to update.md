---
date: 2026-10-22
status: fixed
---
# VirtualizedList large list slow to update

## Error message
`LOG VirtualizedList: You have a large list that is slow to update - make sure your renderItem function renders components that follow React performance best practices like PureComponent, shouldComponentUpdate, etc. {"contentLength": 5562, "dt": 958, "prevDt": 610}`
Plus: taps on Home cards felt delayed with 500 test products (release item 11).

## Cause
1. Every state change on Home (a sale, the toast) redrew ALL product cards (inline `renderItem`, no memo).
2. Each sale ran `loadAll()`: re-read all 500 products + customers + alerts, then redrew everything, before the toast.
3. Every card had a fade-in, also cards appearing while scrolling.

## Fix
- `ProductCard` = `memo(...)` component; its `onSell` / `onMore` never change (`useCallback` + `useRef` to the newest function) → a sale redraws one card.
- A sale updates only that product's stock in state (`setProducts(current => current.map(...))`) and refreshes totals / undo bar / 🔔 in the background (`refreshAfterSale`, no await).
- Fade-in only for the first 12 cards; `initialNumToRender 18`, `maxToRenderPerBatch 12`, `windowSize 7`, `removeClippedSubviews`.
- Search: `useDeferredValue(search)` so typing stays smooth.
Mikkei accepted the fix without a re-test and released 1.2.0 with it (2026-10-22).

## Lesson
In a long list: memo the row, keep its props stable, and change ONE item instead of reloading everything.

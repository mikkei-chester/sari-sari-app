---
status: fixed
date: 2026-10-24
---
# Rendered more hooks than during the previous render

## Error message
```
ERROR [Error: Rendered more hooks than during the previous render.]
Code: today.tsx  > 191 |   useEffect(() => {
```
(and after it: `Couldn't load the report: … NativeStatement.finalizeAsync … Access to closed resource`, a side effect of the screen crashing mid-load)

## Cause
The new `useEffect` for `/today?close=1` (Home's evening card) was placed AFTER `if (totals === null) return null;` in the Report screen. On the first render (still loading) React stopped before it; on the next render it reached it → a different number of hooks → crash.

## Fix
Moved the `useEffect` up, right after `useFocusEffect`, before the early return (`src/app/(tabs)/today.tsx`).

## Lesson
**Hooks (useState, useEffect, useRef, use…) always go at the top of the component, before ANY `return`.** React matches hooks by their order.

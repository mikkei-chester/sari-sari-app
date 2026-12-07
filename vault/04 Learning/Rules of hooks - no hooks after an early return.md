---
confidence: 1
---
# Rules of hooks - no hooks after an early return

## In my own words
React remembers each `useState` (and every other `use...` hook) by its **order** in the component. So every render must call the same hooks in the same order. If a component sometimes `return`s early, any hook written below that `return` is skipped on those renders, React mixes up which state is which, and the app crashes ("Rendered fewer hooks than expected").

## Smallest example
```tsx
function MonthBody(props) {
  const [sharing, setSharing] = useState(false); // ✓ above the early return
  if (props.empty) {
    return <EmptyState ... />;
  }
  // const [x, setX] = useState(0); ✗ here it would be skipped when empty
  return <View>...</View>;
}
```

## Where I used it
- `src/components/SnapChoices.tsx` (2026-12-08): the "No item seen" early return sits after its `useState` / `useEffect`
`src/app/monthly.tsx`, `MonthBody`: the `sharing` state (for Share the month) sits above the early return that shows "Nothing sold this month yet".

## Gotchas
- Same for hooks inside `if`, loops, or after `&&`: always at the top level of the component.
- Plain functions (like `shareMonth`) can go anywhere; only the `use...` calls have this rule.

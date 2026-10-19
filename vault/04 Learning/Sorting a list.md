---
confidence: 1
---
# Sorting a list

## In my own words
`list.sort(compare)` puts a list in order. `compare(a, b)` answers "which comes first?" with a number:
- negative → `a` first
- positive → `b` first
- 0 → keep them as they are

## Smallest example
```ts
// Biggest balance first; same balance → A to Z
const sorted = [...customers].sort((a, b) => {
  if (b.balance !== a.balance) {
    return b.balance - a.balance;
  }
  return a.name.localeCompare(b.name);
});
```

## Where I used it
- `src/app/(tabs)/customers.tsx`: the Utang list, the biggest utang first (v9 Phase 3).

## Gotchas
- `sort()` CHANGES the list it's called on. With React state, copy it first: `[...customers].sort(...)`.
- `b - a` = biggest first, `a - b` = smallest first.
- Text: `a.name.localeCompare(b.name)` (handles capitals and ñ better than `<`).

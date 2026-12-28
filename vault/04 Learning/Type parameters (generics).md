---
date: 2026-11-04
confidence: 1
---
# Type parameters (generics)

## In my own words
A component or function can take a TYPE as a setting, written `<T>`. Then TypeScript knows that what comes out is the same type as what went in, without me writing two versions.

## Smallest example
```tsx
type Option<T> = { value: T; label: string };

function SlidingSegment<T>(props: { options: Option<T>[]; value: T; onChange: (value: T) => void }) { ... }

// numbers on Report:
<SlidingSegment options={[{ value: 1, label: "Today" }]} value={days} onChange={setDays} />
// text on GCash & load:
<SlidingSegment options={[{ value: "cashin", label: "Cash-in" }]} value={kind} onChange={setKind} />
```
TypeScript works out `T` by itself: `number` on Report, `"cashin" | "cashout" | "load"` on GCash, so `onChange` hands back the right kind.

## Where I used it
`src/components/SlidingSegment.tsx`.

## Gotchas
- `T` is just a name; any name works (`Value`), `T` is the habit.
- In a `.tsx` file, an arrow function needs `<T,>` (with a comma) so it isn't read as a JSX tag; a normal `function` doesn't.

- 2026-11-18: `peekScreen<T>(name)` / `useRemembered<T>(name)` in `src/peek.ts`: one memory for any screen's list; `useRemembered<Receipt[]>("receipts-1")` makes `data` a `Receipt[] | null`.

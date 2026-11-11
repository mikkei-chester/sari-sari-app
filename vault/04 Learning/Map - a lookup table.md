---
confidence: 1
---
# Map - a lookup table

## In my own words
A `Map` holds pairs: a key and its value. You put things in with `set(key, value)` and get them back with `get(key)`. It's faster and clearer than searching an array with `find` every time, when you look things up many times.

## Smallest example
```ts
const pesosByDay = new Map<string, number>(); // keys are text, values are numbers
pesosByDay.set("2026-10-12", 2430);
pesosByDay.get("2026-10-12"); // 2430
pesosByDay.get("2026-10-13"); // undefined (not in the map)
pesosByDay.get("2026-10-13") ?? 0; // 0: `??` gives a fallback for undefined
```

## Where I used it
`src/app/monthly.tsx`, `DayByDay`: the database only returns days that had sales. The map turns that list into a lookup, so each of the 31 bars asks "how much on this day?" and gets 0 for days with no sales.

## Gotchas
- `Map<string, number>`: the `<...>` says the key and value types (a type parameter, see [[Type parameters (generics)]]).
- `get` returns `undefined` for a missing key, so add `?? 0` (or check) before doing math.

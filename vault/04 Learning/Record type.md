---
confidence: 1
---
# Record type

## In my own words
`Record<Keys, Value>` is TypeScript's way to say "an object with exactly these keys, and every value is this type". If I forget one of the keys, TypeScript complains, so a lookup table can't miss a case.

## Smallest example
```ts
type Moment = "morning" | "selling";
const GREETING: Record<Moment, string> = {
  morning: "Good morning",
  selling: "Busy day",
};
```

## Where I used it
`MOMENT_POSE` in `src/widget/widgetParts.tsx`: one Sarry picture for each store moment ([[Widgets - the store's day plus the awning]]).

## Gotchas
- `require()` of a picture gives a number, so the pose table is `Record<Moment, number>`.
- Adding a new moment to the `Moment` type makes every `Record<Moment, ...>` show an error until it gets that key. That's the point.

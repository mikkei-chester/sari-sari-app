---
confidence: 1
---
# onLongPress

## In my own words
A `Pressable` can react to two kinds of taps: `onPress` (a normal tap) and `onLongPress` (holding the finger down about half a second). One card can do two jobs.

## Smallest example
```tsx
<Pressable onPress={() => sellOne()} onLongPress={() => openSheet()}>
  <Text>Coke</Text>
</Pressable>
```

## Where I used it
Home product cards: tap = sell 1, hold = the quantity sheet ([[Compact product cards - 3 per row]]).

## Gotchas
- Nobody knows a long-press exists unless they're told → there's also a visible ⋯ button doing the same thing.
- Scrolling doesn't fire `onPress`: the finger moving cancels the tap.

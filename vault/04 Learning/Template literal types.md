---
confidence: 1
---
# Template literal types

## In my own words
A type can be a pattern of text, like a template string. `custom_${number}` means "the word custom_ followed by a number": "custom_1" and "custom_27" fit, "custom_abc" doesn't.

## Smallest example
```ts
type Id = "gcash" | "maya" | `custom_${number}`;
const a: Id = "custom_3"; // ok
const b: Id = "custom_x"; // error
```

## Where I used it
`ServiceWallet` in `src/services.ts`: the built-in wallets are fixed words, the ones I name myself are `custom_1`, `custom_2`...

## Gotchas
- Only the TYPE is checked; at runtime it is just a string, so `isCustomWallet` still checks with `startsWith("custom_")`.
- The `${...}` here is type syntax, not the string template you use in values (but it looks the same).

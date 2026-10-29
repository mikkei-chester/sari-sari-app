---
confidence: 1
---
# as const

## In my own words
Tells TypeScript "these values won't change, remember them exactly". Without it, `["snapCapture.front"]` is just a list of any strings; with it, TypeScript knows the exact words.

## Smallest example
```ts
const STEPS = ["snapCapture.front", "snapCapture.side"] as const;
t(STEPS[0]); // OK: t() knows "snapCapture.front" is a real key in en.ts
t("snapCapture." + status); // error: TypeScript can't check a glued-together string
```

## Where I used it
`src/components/SnapCapture.tsx`: `STEPS` and `STATUS_WORDS` (the guided Snap photos).

## Gotchas
- Our `t()` only accepts keys that exist in `en.ts`. Glued strings (`"a." + b`) fail; use a list or object `as const` instead.
- Also used in `Gradient.tsx` for the 2 colors LinearGradient wants.

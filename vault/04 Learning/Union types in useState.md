---
confidence: 1
---
# Union types in useState

## In my own words
`"print" | "share" | null` is a **union type**: the value can only be one of those exact things. Better than a plain `true/false` when I need to know *which* thing is happening, and TypeScript stops typos like `"prnt"`.

## Smallest example
```tsx
const [busy, setBusy] = useState<"print" | "share" | null>(null);
setBusy("print");          // ok
setBusy("prnt");           // red underline: not allowed
busy === "print" ? "Making labels…" : "Print"
```
`<...>` after `useState` tells TypeScript the type, because from `null` alone it can't guess.

## Where I used it
`src/app/labels.tsx`: the pressed button says "Making labels…" (UX audit fix 4). Also payment methods (`'cash' | 'gcash' | 'maya'`).

## Gotchas
- `null` means "nothing busy", so check `busy !== null`, not `busy === false`.

Related: [[useState]], [[TypeScript in this app]]

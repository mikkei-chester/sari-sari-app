---
confidence: 1
---
# keyof - a field name as a type

**In my own words:** `keyof T` means "one of the field names of T". TypeScript then stops me from typing a name that doesn't exist.

**Smallest example:**
```ts
type Person = { name: string; phone: string };
function change(field: keyof Person, text: string) {
  return { [field]: text }; // field can only be "name" or "phone"
}
```

**Where I used it:** `changeDetail` in `src/components/ServiceSheet.tsx`, so one function updates any of the four boxes.

**Gotchas:** `[field]: text` with square brackets uses the VALUE of `field` as the name; without them the name would be the word "field".

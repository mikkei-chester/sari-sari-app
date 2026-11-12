---
confidence: 1
topic: typescript
---
# Passing a useState setter as a prop

## In my own words
A child component can change the parent's state if the parent hands it its `setX`. TypeScript's name for the type of a `setX` is `Dispatch<SetStateAction<T>>`: "a function that takes a new T, OR a function from the current T to a new T".

## Smallest example
```ts
import { Dispatch, SetStateAction } from "react";

type Props = {
  value: string | null;
  onChange: Dispatch<SetStateAction<string | null>>; // = a useState setter
};

// parent
const [expiresOn, setExpiresOn] = useState<string | null>(null);
<ExpiryChooser value={expiresOn} onChange={setExpiresOn} />

// child: both forms work
props.onChange(null);
props.onChange((current) => (current === null ? null : addDays(current, 1)));
// and it can be handed on to another child as it is:
<DateWheel value={draft ?? today} onChange={setDraft} />
```

## Where I used it in the app
`src/components/ExpiryChooser.tsx` (the expiry chips + day stepper), used by `ProductPicker` and `ProductForm`. [[Expiry dates]]

## Gotchas
- A plain `(date: string | null) => void` type would NOT allow the function form (see [[setState with a function]]). The − / + it was first needed for became a wheel ([[Expiry date - a line and a wheel sheet]]), but the type still fits a setter.
- The parent still owns the value; the child only asks for changes.

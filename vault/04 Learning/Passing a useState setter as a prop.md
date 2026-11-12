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
```

## Where I used it in the app
`src/components/ExpiryChooser.tsx` (the expiry chips + day stepper), used by `ProductPicker` and `ProductForm`. [[Expiry dates]]

## Gotchas
- A plain `(date: string | null) => void` type would NOT allow the function form, and holding − / + needs it (see [[setState with a function]]).
- The parent still owns the value; the child only asks for changes.

---
confidence: 1
topic: react
---
# Props and components

## In my own words (one or two sentences)
A component is a function that returns screen pieces. Props are the settings I pass in, like attributes on an HTML tag. Same component + different props = reuse.

## Smallest example
```tsx
type GreetingProps = { name: string; loud?: boolean }; // ? = optional

function Greeting(props: GreetingProps) {
  return <Text>{props.loud ? "HELLO" : "Hello"} {props.name}</Text>;
}

<Greeting name="Aling Nena" loud={true} />
```

## Where I used it in the app
- `src/components/ProductForm.tsx`, used by `add.tsx` and `edit/[id].tsx` ([[Add Product]])
- `onSave` prop: the screen passes a function, the form calls it after its checks

## Gotchas
- `useState(props.initial...)` only uses the starting value once. So the edit screen waits until the product is loaded before showing the form.
- `<>...</>` (Fragment) groups elements without adding a layout box.
- Shared components go in `src/components/`, not `src/app/` (every file in `src/app/` becomes a screen).

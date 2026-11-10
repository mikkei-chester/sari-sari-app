---
confidence: 1
---
# React Compiler and "use no memo"

## In my own words
Sarry has the React Compiler on (`app.json` → `experiments.reactCompiler`). While building, it rewrites every component (a function with a Capital name that returns JSX) so React remembers results between redraws. The rewritten code asks React for a memory box (`useMemoCache`), so it only works while React itself is drawing the component. A file can say "don't rewrite me" with the line `"use no memo";` at the very top.

## Smallest example
```tsx
"use no memo"; // first line of the file, before the imports

function Widget(props: { title: string }) {
  return <TextWidget text={props.title} />;
}
```

## Where I used it
`src/widget/SarryWidget.tsx` and `src/widget/fallback.tsx`: the widget library calls `Widget(props)` as a plain function, outside React, so the rewritten version crashed and the widget stayed blank ([[Widget placed but blank]]).

## Gotchas
- It must be the first statement in the file. Comments above it are fine, imports are not.
- Only Capital-name functions (components) and `use...` functions (hooks) get rewritten. Lower-case helpers are left alone.
- Normal screens should keep the compiler: it only matters when something calls a component without React.

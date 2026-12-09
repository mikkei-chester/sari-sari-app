---
confidence: 1
---
# Step state machine

## In my own words
A screen that walks through steps keeps ONE piece of state: which step it's on. The type is a union of words, so it can only be one of them. The screen looks at that word and shows the matching view; moving on is just `setStep("next")`. No pile of true/false flags that can disagree with each other.

## Smallest example
```tsx
type Step = "tips" | "camera" | "result";
const [step, setStep] = useState<Step>("tips");

if (step === "tips") {
  return <Button title="Start" onPress={() => setStep("camera")} />;
}
if (step === "result") {
  return <Text>Done</Text>;
}
return <Camera onDone={() => setStep("result")} />;
```

## Where I used it
`src/app/snap-checkup.tsx`: tips → counter → hand → items → stranger → result. `goTo(step)` also starts a fresh `SnapPhotoGuide` for each camera step.

## Gotchas
- `setStep` doesn't change `step` right away: inside the same function, `step` is still the old value (read it before you call `setStep`).
- Early `return`s (one per step) keep each view short. Hooks (`useState`, `useEffect`) must all come BEFORE the first `return`.
- A class can have a default value in its constructor: `constructor(waitForChange = true)`, so `new SnapPhotoGuide()` still works the old way.

Links: [[Union types in useState]]

---
confidence: 1
topic: react
---
# Custom hooks and useRef

## In my own words (one or two sentences)
A custom hook is my own function named `useSomething` that uses React hooks inside, so several screens can share the same behavior. `useRef` keeps a value between renders without re-drawing the screen when it changes.

## Smallest example
```tsx
export function usePinGate() {
  const [visible, setVisible] = useState(false);
  const pendingAction = useRef<(() => void) | null>(null); // .current holds the value

  function askPin(action: () => void) {
    pendingAction.current = action; // no re-draw needed for this
    setVisible(true);               // this one re-draws (shows the popup)
  }
  const pinModal = <Modal visible={visible}>...</Modal>;
  return { askPin, pinModal };
}

// in a screen:
const { askPin, pinModal } = usePinGate();
<Pressable onPress={() => askPin(() => router.push("/edit/3"))} />
{pinModal}
```

## Where I used it in the app
- `src/components/PinGate.tsx`, used by the product screen, main list (Restore), customer screen and expenses ([[Roadmap]] v5 helper lock)
- `src/components/useShareSale.tsx` (2026-12-25): `{ shareSale, slipDrawing }`, the same pattern. Its ref points at a drawing to ask it for its picture.

## Gotchas
- Hooks only inside components or other hooks, always called in the same order (not inside `if`).
- The screen must put `{pinModal}` in its JSX, or the popup never shows.
- Use state for things on screen, a ref for things the screen doesn't show.

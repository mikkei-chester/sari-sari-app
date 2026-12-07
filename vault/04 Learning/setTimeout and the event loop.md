---
confidence: 1
topic: js
---
# setTimeout and the event loop

## In my own words (one or two sentences)
`setTimeout(fn, 2000)` = "run fn in 2 seconds". JavaScript doesn't stop and wait; it keeps running the app, and the event loop runs `fn` when the time is up and nothing else is busy.

## Smallest example
```tsx
useEffect(() => {
  if (scanning) return;
  const timer = setTimeout(() => {
    setScanning(true);          // camera back on after 2 s
  }, 2000);
  return () => clearTimeout(timer); // screen closed first? cancel it
}, [scanning]);
```

## Where I used it in the app
- `src/app/sell.tsx`: camera rests 2 seconds after each scan so one item isn't sold twice
- `src/components/SnapCheckupCard.tsx` (2026-12-08): `await new Promise((resolve) => setTimeout(resolve, 0))` inside a loop = "let the screen redraw, then carry on", so "Checking 3 of 20" really counts up

## Gotchas
- The function returned from `useEffect` is the **cleanup**. Always clear timers there, or they fire after the screen is gone.
- Same idea as `await` ([[Async and Await]]): slow things wait "off to the side", the app keeps going.

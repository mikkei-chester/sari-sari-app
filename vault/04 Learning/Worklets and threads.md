---
confidence: 1
---
# Worklets and threads

## In my own words
The app's normal JavaScript runs on ONE thread (one worker that does one thing at a time). The camera makes 30 frames per second; if every frame went through that thread, buttons would freeze. A **worklet** is a small function (marked `"worklet"`) that runs on a DIFFERENT thread, the camera's own. It looks at each frame quickly and only sends the few frames we need back to the normal thread.

Normal variables can't be shared between threads, so values both threads need live in a **synchronizable**: a little box with `getDirty()` (read) and `setBlocking(value)` (write). `scheduleOnRN(fn, ...args)` = "run this function on the normal thread, with these values".

## Smallest example
```ts
const busy = createSynchronizable(false);

function onFrame(frame: Frame) {
  "worklet";
  if (!busy.getDirty()) {
    busy.setBlocking(true);
    scheduleOnRN(handleOnNormalThread, frame.width);
  }
  frame.dispose(); // always give the frame back
}
```

## Where I used it
`src/components/LiveScanner.tsx`: `onFrame` resizes a frame on the GPU and sends a 448 × 448 copy to Snap at most ~4 times per second; `busy` stops frames piling up while Snap is still thinking.

## Gotchas
- `frame.dispose()` must ALWAYS run (in `finally`), or the camera stalls.
- Copy pixel memory (`.slice(0)`) before sending it on: the camera reuses it for the next frame.
- Settings passed to the camera must be the same object each time (outside the component or `useMemo`), or it restarts on every redraw.
- The Babel plugin that understands `"worklet"` comes with Expo automatically (react-native-worklets is installed).

---
confidence: 1
---
# Promise around a callback

## In my own words
`Alert.alert` doesn't wait for a tap: it shows the popup and the code keeps going; the button's `onPress` runs *later*. Wrapping it in `new Promise((resolve) => ...)` and calling `resolve(true)` inside `onPress` turns "call me later" into something I can `await`. See [[Async and Await]].

## Smallest example
```ts
function askYesNo(title: string): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(title, "", [
      { text: "No", onPress: () => resolve(false) },
      { text: "Yes", onPress: () => resolve(true) },
    ]);
  });
}
const ok = await askYesNo("Add anyway?");
```

## Where I used it
`src/confirm.ts` → the utang limit warning ([[Customer phone and utang limit]]).
`src/components/useShareSale.tsx` → `takePicture`: `toDataURL(callback)` wrapped in a Promise, with a
`setTimeout` that calls `reject` after 8 s, so a picture that never comes shows an error.

## Gotchas
- If no button is tapped (popup dismissed), the Promise must still resolve, or the `await` waits forever → `onDismiss: () => resolve(false)`.

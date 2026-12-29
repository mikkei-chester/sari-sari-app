---
confidence: 1
---
# onLayout - measure the real space

## In my own words
Every View can tell you how big it really became on this phone. You give it a function in `onLayout`, and React Native calls it when the size is known, and again when it changes (like when the keyboard opens).

## Smallest example
```tsx
const [room, setRoom] = useState(0);
<View style={{ flex: 1 }} onLayout={(event) => setRoom(event.nativeEvent.layout.height)} />
```

## Where I used it
`src/app/welcome.tsx`: the store picture gets the room that is left while typing the store name. See [[Sarry is tiny while typing the store name]].

## Gotchas
- The first draw happens before the size is known, so start with a sensible number (here 0, and a smallest height).
- Don't let the measured size change the same View's size, or it can keep redrawing. Here the ScrollView's height doesn't depend on what's inside it.

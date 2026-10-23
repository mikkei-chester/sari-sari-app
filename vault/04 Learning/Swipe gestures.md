---
confidence: 1
---
# Swipe gestures

## In my own words
A row can be dragged sideways to show a hidden button behind it (like in banking or mail apps). `ReanimatedSwipeable` from react-native-gesture-handler does the dragging; I only say what to draw on each side. Swiping only *shows* the button, I still tap it, so nothing happens by accident.

## Smallest example
```tsx
<ReanimatedSwipeable renderRightActions={() => <Button title="Delete" onPress={remove} />}>
  <Text>Row</Text>
</ReanimatedSwipeable>
```
The whole app must be inside `<GestureHandlerRootView style={{ flex: 1 }}>` once (in the root `_layout.tsx`), or swipes do nothing.

## Where I used it
`src/components/SwipeRow.tsx` (my wrapper: `left` / `right` actions with icon, label, color). Used in the Utang list, Shopping list and Transactions.

## Gotchas
- Swipe RIGHT shows the LEFT actions (the button appears on the left side).
- Close the row after the action with the ref: `ref.current?.close()`.
- A gesture is invisible: every swipe action also has a normal button, and the tips mention the swipe.

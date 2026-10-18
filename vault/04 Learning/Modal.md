---
confidence: 1
topic: react-native
---
# Modal

## In my own words (one or two sentences)
A full screen that slides up over the current screen while `visible` is true. Good for a quick job (like scanning) without leaving the form, so nothing typed is lost.

## Smallest example
```tsx
const [open, setOpen] = useState(false);

<Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
  <BarcodeScanner onScanned={(code) => { setBarcode(code); setOpen(false); }} />
</Modal>
```

## Where I used it in the app
- `src/components/ProductForm.tsx`: barcode scanner over the Add/Edit form

## Gotchas
- `onRequestClose` = what the phone's back button does (Android). Without it, back may not close it.
- The child sends data UP to the parent by calling a function prop (`onScanned`). See [[Props and components]].

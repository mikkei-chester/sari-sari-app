---
confidence: 1
topic: react
---
# Children as a function

## In my own words
Normally `children` is the content you put between the tags. It can also be a function: the component calls it and hands it something (here, `close`) that only the component knows. Like giving someone a recipe instead of the finished dish.

## Smallest example
```tsx
<QuickModal visible={open} onClose={() => setOpen(false)}>
  {(close) => <Button title="Close" onPress={close} />}
</QuickModal>
```
In `QuickModal`, the type is `children: (close: () => void) => ReactNode` and it renders `{children(close)}`.

## Where I used it
- `src/components/QuickModal.tsx` and its users (Sell, Report, Add Item, payment QR, customer QR)

## Gotchas
- The "closing" state lives inside `QuickModal`, so tapping Close redraws only the popup, not the big screen around it. See [[Modal]].
- Buttons inside must use `close`, not the parent's `setOpen(false)`, or they skip the quick hide.

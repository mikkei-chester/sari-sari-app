---
confidence: 1
topic: react-native
---
# Switch

## In my own words (one or two sentences)
An on/off toggle. Its `value` comes from state (true/false), and `onValueChange` gets the new true/false when tapped.

## Smallest example
```tsx
const [trackStock, setTrackStock] = useState(true);
<Switch value={trackStock} onValueChange={setTrackStock} />
```

## Where I used it in the app
- `src/components/ProductForm.tsx`: Track stock on/off ([[Loose items do not track stock]])

## Gotchas
- SQLite has no true/false. Convert in one place: save `trackStock ? 1 : 0`, read `row.track_stock === 1`.

---
confidence: 1
topic: react-native
---
# Image

## In my own words (one or two sentences)
Shows a picture. For a file on the phone, `source={{ uri }}` says where it is. It needs a width and height in its style, or it shows nothing.

## Smallest example
```tsx
<Image source={{ uri: photoUri(product.photo) }} style={{ width: 40, height: 40, borderRadius: 6 }} />
```

## Where I used it in the app
- `src/components/ProductForm.tsx` (preview), `src/app/index.tsx` (small, on rows), `src/app/product/[id].tsx` (big)

## Gotchas
- Store only the file **name** in the database; build the full address with `photoUri()` each time (the app folder's address can change after an update).
- Keep photos in `Paths.document`, not `Paths.cache` (the phone may clear the cache).
- Opening the camera leaves Expo Go for a moment → [[Cannot connect to Expo CLI]] can happen while developing.

---
confidence: 1
topic: react-native
---
# Safe area

## In my own words (one or two sentences)
Parts of the screen the phone uses for itself: the status bar at the top, and at the bottom Android's ◁ ○ □ buttons or the gesture line. `useSafeAreaInsets()` says how many pixels each side takes, so my buttons can stay out of the way.

## Smallest example
```tsx
import { useSafeAreaInsets } from "react-native-safe-area-context";

const insets = useSafeAreaInsets(); // { top, bottom, left, right }
<View style={{ paddingBottom: 16 + insets.bottom }}>...</View>
```

## Where I used it in the app
- `src/app/(tabs)/_layout.tsx`: tab bar height = 64 + insets.bottom
- `src/app/sell.tsx`: bottom buttons and the customer picker

## Gotchas
- A fixed height (like `height: 64`) ignores the phone's bar → 3-button navigation covered the tabs.
- Test with both gesture navigation and 3-button navigation (Settings → Display → Navigation bar).

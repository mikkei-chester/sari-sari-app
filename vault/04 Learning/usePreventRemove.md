---
confidence: 1
---
# usePreventRemove

## In my own words
A hook that stops a screen from closing (back button, swipe, ← in the header) while a condition is true. Instead of closing, it calls my function, which gets the "where were you going" action. When I'm ready, `navigation.dispatch(action)` really leaves.

## Smallest example
```tsx
import { useNavigation } from "expo-router";
import { usePreventRemove } from "expo-router/react-navigation";

const navigation = useNavigation();
usePreventRemove(hasUnsavedStuff, ({ data }) => {
  // ask first, then:
  navigation.dispatch(data.action);
});
```

## Where I used it
`src/app/sell.tsx`: leaving Scan to sell with items not finished with Done asks Stay / Don't sell / Sold.

## Gotchas
- Dispatch only AFTER the condition is false and the screen redrew, or it stops you again. (sell.tsx keeps the action in state and leaves in a `useEffect`.)
- It doesn't catch the app being closed or killed.

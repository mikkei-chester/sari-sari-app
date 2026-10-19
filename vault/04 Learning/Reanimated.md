---
confidence: 1
---
# Reanimated

## In my own words
A library (it came with the Expo template) for smooth animations. It runs them on the phone's UI thread, so they stay smooth even while JavaScript is busy.

## Smallest example
```tsx
const scale = useSharedValue(1);                 // a number the animation changes
const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

<AnimatedPressable
  style={[styles.button, animatedStyle]}
  onPressIn={() => { scale.value = withTiming(0.97); }}  // shrink smoothly
  onPressOut={() => { scale.value = withTiming(1); }}    // back to normal
/>
```
Layout animations need no code: `<Animated.View entering={SlideInDown}>` slides in when it appears.

## Where I used it
- `src/components/PressableScale.tsx`: press feedback for Button, Card, ListRow.
- `src/components/Sheet.tsx`: the panel slides up (`SlideInDown`), the dim layer fades in (`FadeIn`).

## Gotchas
- Change `scale.value`, never `scale` itself.
- `Animated.createAnimatedComponent(Pressable)` once, OUTSIDE the component.
- The count-up money number (`Money.tsx`) does NOT use Reanimated: it's a plain `requestAnimationFrame` loop that changes state (simpler for text).

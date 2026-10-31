import { Easing, FadeInDown, Keyframe } from "react-native-reanimated";

// The app's shared entrance animations, so they all feel the same.
// Reanimated skips them by itself when the phone asks for less motion.

// A popup or ✓ appearing: quick, no bounce. It starts a bit small and clear,
// not at size 0: nothing real grows out of nothing.
// A Keyframe lists what the view looks like at each point of the animation.
export const popIn = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.92 }] },
  100: { opacity: 1, transform: [{ scale: 1 }], easing: Easing.out(Easing.cubic) },
}).duration(160);

// A list row's fade: only the first screen (12 rows), never while scrolling.
// undefined = no animation.
export function listFade(index: number) {
  if (index >= 12) {
    return undefined;
  }
  return FadeInDown.delay(index * 25).duration(200);
}

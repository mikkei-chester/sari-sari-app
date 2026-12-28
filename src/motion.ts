import { Easing, FadeInDown, Keyframe } from "react-native-reanimated";

// The app's shared entrance animations, so they all feel the same.
// Reanimated skips them by itself when the phone asks for less motion.

// Shared timings (design/DESIGN.md §8), so every moving part has the same rhythm.
export const QUICK_MS = 160; // feedback: a press, a ✓, a ring popping
export const MOVE_MS = 220; // something sliding to a new place (a tab's pill)
// Fast at the start, gentle at the end: things "arrive". No springs in Sarry.
export const easeOut = Easing.out(Easing.cubic);
// For loaders that breathe in and out (slow at both ends)
export const easeInOut = Easing.inOut(Easing.sin);
// A stronger ease-out (Emil Kowalski's curve): jumps off at once, glides in.
// For things you tap many times a day: they feel instant.
export const easeOutStrong = Easing.bezier(0.23, 1, 0.32, 1);
// Goes ~6% past the end and settles back ONCE (no wobble): a lively "pop".
// Only for the tab bar's reward on a tap, not for Sarry or popups.
export const easeOutPop = Easing.bezier(0.34, 1.45, 0.64, 1);

// A popup or ✓ appearing: quick, no bounce. It starts a bit small and clear,
// not at size 0: nothing real grows out of nothing.
// A Keyframe lists what the view looks like at each point of the animation.
export const popIn = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.92 }] },
  100: { opacity: 1, transform: [{ scale: 1 }], easing: Easing.out(Easing.cubic) },
}).duration(160);

// "Stack in": a screen's blocks (top card, then each group) rise in one
// after another when the page opens, so it arrives as one movement instead
// of drawing empty and then filling. Use on a wrapper Animated.View:
//   <Animated.View entering={stackIn(0)}>  top card
//   <Animated.View entering={stackIn(1)}>  next block ...
// Only the first 8 blocks move; the rest are just there.
export function stackIn(index: number) {
  if (index >= 8) {
    return undefined;
  }
  return FadeInDown.delay(index * 30).duration(200).easing(easeOut);
}

// A list row's fade: only the first screen (12 rows), never while scrolling.
// undefined = no animation.
export function listFade(index: number) {
  if (index >= 12) {
    return undefined;
  }
  return FadeInDown.delay(index * 25).duration(200);
}

// The same pop, but waiting its turn: things that arrive one after another
// (the products around Sarry on the welcome page). A new Keyframe each time,
// because setting a delay on the shared popIn would change it everywhere.
export function popInAfter(delayMs: number) {
  return new Keyframe({
    0: { opacity: 0, transform: [{ scale: 0.6 }] },
    100: { opacity: 1, transform: [{ scale: 1 }], easing: Easing.out(Easing.cubic) },
  })
    .duration(MOVE_MS)
    .delay(delayMs);
}

import { useEffect, useState } from "react";
import {
  cancelAnimation,
  Easing,
  EasingFunction,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

// Helpers every loader uses.

type LoopOptions = {
  easing?: EasingFunction; // default: linear (only right for things that spin)
  reverse?: boolean; // true = 0 → 1 → 0 → 1 (breathing); false = 0 → 1, jump to 0, again
  delayMs?: number; // wait this long before the first round (to stagger dots)
};

// A number that goes from 0 to 1 over and over, for as long as the loader is
// on screen. Each loader turns it into a spin, a hop, a fade...
//   const progress = useLoop(900);  →  rotate: `${progress.value * 360}deg`
//
// With the phone's "Remove animations" on it stays at 0: the loader is still
// shown, it just doesn't move (Sarry's rule: show the end state at once).
export function useLoop(durationMs: number, options: LoopOptions = {}) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      return;
    }
    const oneRound = withTiming(1, { duration: durationMs, easing: options.easing ?? Easing.linear });
    // withRepeat(…, -1) = repeat forever; the 3rd value = go back and forth
    progress.value = withDelay(options.delayMs ?? 0, withRepeat(oneRound, -1, options.reverse ?? false));
    // When the loader leaves the screen, stop the loop
    return () => cancelAnimation(progress);
  }, [reduceMotion, durationMs]);

  return progress;
}

// false at first, true after `delayMs`. Skeletons use it so a quick load
// (most of Sarry's are 0.05–0.2 s) never flashes a skeleton at all.
// See vault/02 Decisions/No skeletons - placeholders and measure first.md
export function useShowAfter(delayMs: number) {
  const [show, setShow] = useState(delayMs <= 0);
  useEffect(() => {
    if (delayMs <= 0) {
      return;
    }
    const timer = setTimeout(() => setShow(true), delayMs);
    // If the screen finishes loading first, the timer is cancelled
    return () => clearTimeout(timer);
  }, [delayMs]);
  return show;
}

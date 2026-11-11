import { ReactNode, useEffect, useRef } from "react";
import { Pressable, StyleProp, ViewStyle } from "react-native";

import { keyTap } from "@/feedback";

// A − / + button you can HOLD: a tap steps once; holding keeps stepping,
// slowly first, then faster (after a delivery, +24 is one hold instead of 24
// taps). Letting go stops it.
//   <RepeatPressable onStep={() => change(item, 1)}>...</RepeatPressable>
// onStep must use the NEWEST count (a functional state update, e.g.
// setCount((current) => current + 1)), because it runs many times between draws.
type RepeatPressableProps = {
  onStep: () => void;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  hitSlop?: number;
  accessibilityLabel?: string;
};

const HOLD_MS = 400; // how long to hold before it starts repeating
const SLOW_MS = 150; // the first steps
const FAST_MS = 60; // after FAST_AFTER steps
const FAST_AFTER = 8;

export default function RepeatPressable(props: RepeatPressableProps) {
  // The repeating timer (null = not repeating). A ref: changing it doesn't redraw.
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const steps = useRef(0);
  // The newest onStep (the screen gives a new function every draw)
  const onStepRef = useRef(props.onStep);
  onStepRef.current = props.onStep;

  function stop() {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }

  // One step, then plan the next one: slower first, faster later
  function repeat() {
    onStepRef.current();
    steps.current = steps.current + 1;
    timer.current = setTimeout(repeat, steps.current > FAST_AFTER ? FAST_MS : SLOW_MS);
  }

  // If the button goes away while held, stop the timer
  useEffect(() => stop, []);

  return (
    <Pressable
      style={props.style}
      hitSlop={props.hitSlop}
      onPress={() => {
        keyTap();
        props.onStep();
      }}
      delayLongPress={HOLD_MS}
      onLongPress={() => {
        keyTap();
        steps.current = 0;
        repeat();
      }}
      onPressOut={stop}
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel}
      accessibilityHint="Hold to keep going"
    >
      {props.children}
    </Pressable>
  );
}

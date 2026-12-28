import { ReactNode } from "react";
import { AccessibilityRole, GestureResponderEvent, Insets, Pressable, StyleProp, ViewStyle } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";

// Something you can press that shrinks a tiny bit while your finger is on it
// (the "press feedback" from the Design Brief). Button, ListRow and Card use it.
//
// Reanimated runs the animation on the phone's UI thread, so it stays smooth
// even while JavaScript is busy (e.g. saving a sale).
//   useSharedValue(1)  = a number the animation can change (1 = normal size)
//   withTiming(0.97)   = "slide to 0.97 smoothly" instead of jumping
//   useAnimatedStyle   = a style that follows the shared value
type PressableScaleProps = {
  children: ReactNode;
  onPress?: (event: GestureResponderEvent) => void;
  // The event says where the finger is (event.nativeEvent.pageX / pageY)
  onLongPress?: (event: GestureResponderEvent) => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  // What a screen reader says, e.g. "Back up now"
  accessibilityLabel?: string;
  accessibilityRole?: AccessibilityRole; // "button" by default
  // Extra tap area around it (default 6 on every side), so a small-looking
  // button is still easy to hit (Design Brief: 48px to TAP)
  hitSlop?: number | Insets;
  // A main button or tab: it sinks a bit deeper. Everything here presses softly
  // (see PRESS_IN_MS). Only the look is slow: the action runs the moment you let go.
  soft?: boolean;
  selected?: boolean; // a tab that's open now (for screen readers)
  // Android's ripple from the finger, in this color (e.g. "rgba(255,255,255,0.28)").
  // Only where the shape is clipped (Button) or square (ListRow): on a rounded
  // card that isn't clipped, the ripple would show square corners.
  ripple?: string;
};

// A Pressable that Reanimated can animate (made once, outside the component)
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// How long a hold takes, in ms. React Native's default is 500, which felt
// slow (Mikkei: "sometimes doesn't respond quickly at all"), and the longer
// the wait, the more likely the finger drifts and the list takes it as a
// scroll (that cancels the hold without a word). Android's own is ~400.
const HOLD_MS = 350;

// The soft press: down a little slower, back up slower still, so a button feels
// like it has weight. (Cards you can hold keep the quick release: tap to sell
// must feel instant.)
const PRESS_IN_MS = 130;
const PRESS_OUT_MS = 240;

export default function PressableScale(props: PressableScaleProps) {
  const scale = useSharedValue(1);
  const canHold = props.onLongPress !== undefined;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      // The screen's style (size, flex, colors) + the shrink animation
      style={[props.style, animatedStyle]}
      onPress={props.onPress}
      onLongPress={props.onLongPress}
      // foreground: drawn over the content, so a gradient inside doesn't hide it
      android_ripple={props.ripple !== undefined ? { color: props.ripple, foreground: true } : undefined}
      delayLongPress={HOLD_MS}
      disabled={props.disabled}
      hitSlop={props.hitSlop ?? 6}
      onPressIn={() => {
        if (canHold) {
          // Holdable: the normal quick shrink, then it keeps shrinking slowly
          // until the hold fires, so you SEE the hold working ("keep holding").
          // A quick tap lets go long before the slow part shows.
          scale.value = withSequence(
            withTiming(0.97, { duration: 80 }),
            withTiming(0.92, { duration: HOLD_MS - 80 })
          );
        } else {
          scale.value = withTiming(props.soft ? 0.95 : 0.97, { duration: PRESS_IN_MS, easing: Easing.out(Easing.quad) });
        }
      }}
      onPressOut={() => {
        scale.value = withTiming(1, { duration: canHold ? 120 : PRESS_OUT_MS, easing: Easing.out(Easing.cubic) });
      }}
      accessibilityRole={props.accessibilityRole ?? "button"}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={{
        disabled: props.disabled === true,
        selected: props.selected,
        // One choice out of a few (radio): screen readers say "checked" / "not checked"
        checked: props.accessibilityRole === "radio" ? props.selected === true : undefined,
      }}
    >
      {props.children}
    </AnimatedPressable>
  );
}

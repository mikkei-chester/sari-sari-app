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
  onPress?: () => void;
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
  // A main button: it sinks and comes back more slowly, so it feels soft and
  // heavy. Only the look is slower: the action still runs the moment you let go.
  soft?: boolean;
};

// A Pressable that Reanimated can animate (made once, outside the component)
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// How long a hold takes, in ms. React Native's default is 500, which felt
// slow (Mikkei: "sometimes doesn't respond quickly at all"), and the longer
// the wait, the more likely the finger drifts and the list takes it as a
// scroll (that cancels the hold without a word). Android's own is ~400.
const HOLD_MS = 350;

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
        } else if (props.soft) {
          scale.value = withTiming(0.95, { duration: 140, easing: Easing.out(Easing.quad) });
        } else {
          scale.value = withTiming(0.97, { duration: 80 });
        }
      }}
      onPressOut={() => {
        scale.value = withTiming(1, { duration: props.soft ? 240 : 120, easing: Easing.out(Easing.cubic) });
      }}
      accessibilityRole={props.accessibilityRole ?? "button"}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={{ disabled: props.disabled === true }}
    >
      {props.children}
    </AnimatedPressable>
  );
}

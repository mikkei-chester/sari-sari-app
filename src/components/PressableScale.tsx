import { ReactNode } from "react";
import { AccessibilityRole, Insets, Pressable, StyleProp, ViewStyle } from "react-native";
import Animated, { EntryOrExitLayoutType, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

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
  onLongPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  // What a screen reader says, e.g. "Back up now"
  accessibilityLabel?: string;
  accessibilityRole?: AccessibilityRole; // "button" by default
  // Extra tap area around it (default 6 on every side), so a small-looking
  // button is still easy to hit (Design Brief: 48px to TAP)
  hitSlop?: number | Insets;
  // A Reanimated "entering" animation, e.g. FadeInDown.delay(100)
  entering?: EntryOrExitLayoutType;
};

// A Pressable that Reanimated can animate (made once, outside the component)
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function PressableScale(props: PressableScaleProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      // The screen's style (size, flex, colors) + the shrink animation
      style={[props.style, animatedStyle]}
      onPress={props.onPress}
      onLongPress={props.onLongPress}
      disabled={props.disabled}
      hitSlop={props.hitSlop ?? 6}
      entering={props.entering}
      onPressIn={() => {
        scale.value = withTiming(0.97, { duration: 80 });
      }}
      onPressOut={() => {
        scale.value = withTiming(1, { duration: 120 });
      }}
      accessibilityRole={props.accessibilityRole ?? "button"}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={{ disabled: props.disabled === true }}
    >
      {props.children}
    </AnimatedPressable>
  );
}

import { useEffect } from "react";
import { StyleProp, ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";

import { easeOutStrong } from "@/motion";

// A ring that spreads out once and fades, like a drop hitting water. For the
// "sale done" ✓ on the receipt (a peak moment, once per customer).
//   <RippleRing size={68} color={colors.white} delayMs={0} style={...position} />
// Put it right behind the thing it ripples from (same size, same place).
// It plays once when it appears; with "Remove animations" on it doesn't show.
type RippleRingProps = {
  size: number;
  color: string;
  delayMs: number;
  style?: StyleProp<ViewStyle>;
};

export default function RippleRing(props: RippleRingProps) {
  // 0 = the ring's own size and clearly seen, 1 = 1.9× as big and gone
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(props.delayMs, withTiming(1, { duration: 650, easing: easeOutStrong }));
  }, []);

  const style = useAnimatedStyle(() => ({
    opacity: 0.7 * (1 - progress.value),
    transform: [{ scale: 1 + 0.9 * progress.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { width: props.size, height: props.size, borderRadius: props.size / 2, borderWidth: 3, borderColor: props.color },
        props.style,
        style,
      ]}
    />
  );
}

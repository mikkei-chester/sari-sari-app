import { ReactNode, useEffect, useRef } from "react";
import { StyleProp, ViewStyle } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";

// A quick "hop" (it grows a little and back, about 0.2 s, no bounce) each time
// `trigger` changes, so a number that just changed catches the eye: the
// customer's total on Scan to sell and in Counter Mode.
//   <Hop trigger={total}><Text>{formatPeso(total)}</Text></Hop>
// Not on the first draw, only when the value changes after that.
export default function Hop(props: { trigger: number | string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const scale = useSharedValue(1);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    scale.value = withSequence(
      withTiming(1.1, { duration: 90, easing: Easing.out(Easing.quad) }),
      withTiming(1, { duration: 130, easing: Easing.out(Easing.cubic) })
    );
  }, [props.trigger]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return <Animated.View style={[props.style, style]}>{props.children}</Animated.View>;
}

import { ReactNode, useEffect } from "react";
import { StyleProp, ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";

// Shakes what's inside once (left-right-left, 200 ms) when `trigger` changes
// to a new number above 0: "this box is wrong". For boxes that aren't the
// shared Input (Input has its own `shake` prop), e.g. Add Product's boxes.
//   <Shake trigger={priceShake}><TextInput ... /></Shake>
export default function Shake(props: { trigger: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const x = useSharedValue(0);

  useEffect(() => {
    if (props.trigger > 0) {
      x.value = withSequence(
        withTiming(-8, { duration: 50 }),
        withTiming(8, { duration: 50 }),
        withTiming(-5, { duration: 50 }),
        withTiming(0, { duration: 50 })
      );
    }
  }, [props.trigger]);

  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return <Animated.View style={[props.style, style]}>{props.children}</Animated.View>;
}

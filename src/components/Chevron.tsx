import { useEffect } from "react";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import Icon from "@/components/Icon";

// The ⌄ arrow of something that opens and closes ("Show details", "Comes in
// cases or boxes?"): it TURNS to ⌃ in 0.2 s instead of swapping icons, so you
// see that the part below opened or closed.
export default function Chevron(props: { open: boolean; size: number; color: string }) {
  const turn = useSharedValue(props.open ? 180 : 0);

  useEffect(() => {
    turn.value = withTiming(props.open ? 180 : 0, { duration: 200, easing: Easing.out(Easing.cubic) });
  }, [props.open]);

  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }));
  return (
    <Animated.View style={style}>
      <Icon name="expand-more" size={props.size} color={props.color} />
    </Animated.View>
  );
}

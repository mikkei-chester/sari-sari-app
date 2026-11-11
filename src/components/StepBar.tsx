import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useEffect } from "react";

import { useTheme } from "@/useTheme";

// "Step 2 of 3": one short bar per step. Reaching a step FILLS its bar from
// the left (0.25 s) instead of the color jumping, so moving forward feels
// like progress. Add Product uses it.
export default function StepBar(props: { count: number; step: number }) {
  const bars = [];
  for (let number = 1; number <= props.count; number++) {
    bars.push(<Segment key={number} on={number <= props.step} />);
  }
  return <View style={styles.row}>{bars}</View>;
}

// One bar: a grey track with a green fill that grows from the left
function Segment(props: { on: boolean }) {
  const { colors } = useTheme();
  const fill = useSharedValue(props.on ? 1 : 0);

  useEffect(() => {
    fill.value = withTiming(props.on ? 1 : 0, { duration: 250, easing: Easing.out(Easing.cubic) });
  }, [props.on]);

  // scaleX grows the fill sideways; transformOrigin "left" = it grows from the left edge
  const style = useAnimatedStyle(() => ({ transform: [{ scaleX: fill.value }] }));
  return (
    <View style={[styles.track, { backgroundColor: colors.greyBg }]}>
      <Animated.View style={[styles.fill, { backgroundColor: colors.green, transformOrigin: "left" }, style]} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 6,
  },
  track: {
    width: 22,
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  fill: {
    flex: 1,
  },
});

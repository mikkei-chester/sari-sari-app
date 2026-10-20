import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

// A thin bar that fills up to `value` (0 to 1) with a smooth slide when it
// appears or changes, e.g. how much of an utang is already paid.
//   <ProgressBar value={0.4} color={colors.green} track={colors.greyBg} />
type ProgressBarProps = {
  value: number; // 0 = empty, 1 = full
  color: string;
  track: string; // the empty part's color
  height?: number; // default 6
};

export default function ProgressBar(props: ProgressBarProps) {
  const height = props.height ?? 6;
  // Starts empty, then slides to the value
  const fill = useSharedValue(0);

  useEffect(() => {
    // Keep it between 0 and 1, whatever comes in
    const clamped = Math.max(0, Math.min(1, props.value));
    fill.value = withTiming(clamped, { duration: 600 });
  }, [props.value]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${fill.value * 100}%`,
  }));

  return (
    <View style={[styles.track, { height: height, borderRadius: height / 2, backgroundColor: props.track }]}>
      <Animated.View style={[{ height: height, borderRadius: height / 2, backgroundColor: props.color }, fillStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: "100%",
    overflow: "hidden",
  },
});

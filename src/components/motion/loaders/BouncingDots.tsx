import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { easeInOut } from "@/motion";
import { useTheme } from "@/useTheme";

import { useLoop } from "./hooks";

// Three dots that rise and fall one after the other ("thinking...").
//   <BouncingDots />   or   <BouncingDots size={10} color={colors.purple} />
// Each dot goes up and down on its own loop; the next one starts 120 ms
// later, so together they make a wave. Smooth up and down, no bounce.
type BouncingDotsProps = {
  size?: number; // each dot, default 8
  color?: string; // default green
};

export default function BouncingDots(props: BouncingDotsProps) {
  const { colors } = useTheme();
  const size = props.size ?? 8;
  const color = props.color ?? colors.green;
  return (
    <View style={[styles.row, { gap: size * 0.6, paddingTop: size }]} accessibilityRole="progressbar">
      <Dot size={size} color={color} delayMs={0} />
      <Dot size={size} color={color} delayMs={120} />
      <Dot size={size} color={color} delayMs={240} />
    </View>
  );
}

function Dot(props: { size: number; color: string; delayMs: number }) {
  // 0 → 1 → 0 ... (reverse), 300 ms each way
  const progress = useLoop(300, { easing: easeInOut, reverse: true, delayMs: props.delayMs });
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -props.size * progress.value }] }));
  return (
    <Animated.View
      style={[{ width: props.size, height: props.size, borderRadius: props.size / 2, backgroundColor: props.color }, style]}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-end",
  },
});

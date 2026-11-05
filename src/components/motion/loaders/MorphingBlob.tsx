import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { useTheme } from "@/useTheme";

import { useLoop } from "./hooks";

// A soft shape that seems to change form while it waits.
//   <MorphingBlob />   or   <MorphingBlob size={56} />
// How (no shape morphing needed): two rounded squares lie on top of each
// other, see-through, turning slowly in opposite directions and stretching a
// little. Where they overlap, the outline keeps changing.
export default function MorphingBlob(props: { size?: number }) {
  const { colors } = useTheme();
  const size = props.size ?? 44;
  const progress = useLoop(4000);

  // Math.sin goes -1 → 1 → -1 once per round, for the gentle stretch
  const greenStyle = useAnimatedStyle(() => {
    const wave = Math.sin(progress.value * Math.PI * 2);
    return { transform: [{ rotate: `${progress.value * 360}deg` }, { scaleX: 1 + 0.08 * wave }] };
  });
  const yellowStyle = useAnimatedStyle(() => {
    const wave = Math.sin(progress.value * Math.PI * 2);
    return { transform: [{ rotate: `${45 - progress.value * 360}deg` }, { scaleY: 1 + 0.08 * wave }] };
  });

  const shape = { width: size * 0.78, height: size * 0.78, borderRadius: size * 0.3 };
  return (
    <View style={[styles.box, { width: size, height: size }]} accessibilityRole="progressbar">
      <Animated.View style={[styles.shape, shape, { backgroundColor: colors.yellow, opacity: 0.7 }, yellowStyle]} />
      <Animated.View style={[styles.shape, shape, { backgroundColor: colors.green, opacity: 0.8 }, greenStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: "center",
    justifyContent: "center",
  },
  shape: {
    position: "absolute",
  },
});

import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle } from "react-native-reanimated";

import { useTheme } from "@/useTheme";

import { useLoop } from "./hooks";

// The classic phone spinner: 12 short spokes in a circle, one bright, the
// ones behind it fading.
//   <SpokeSpinner />   or   <SpokeSpinner size={32} color={colors.textSoft} />
// How: the spokes never change; the whole wheel turns one spoke at a time
// (Easing.steps(12) = 12 jumps per round instead of a smooth turn).
const SPOKES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

export default function SpokeSpinner(props: { size?: number; color?: string }) {
  const { colors } = useTheme();
  const size = props.size ?? 28;
  const color = props.color ?? colors.textSoft;
  const progress = useLoop(1000, { easing: Easing.steps(12) });
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${progress.value * 360}deg` }] }));

  const spokeWidth = Math.max(2, size * 0.09);
  const spokeLength = size * 0.27;
  return (
    <Animated.View style={[{ width: size, height: size }, turn]} accessibilityRole="progressbar">
      {SPOKES.map((i) => (
        // Each spoke sits in a full-size box turned i × 30°, at the box's top
        <View key={i} style={[StyleSheet.absoluteFill, styles.center, { transform: [{ rotate: `${i * 30}deg` }] }]}>
          <View
            style={{
              width: spokeWidth,
              height: spokeLength,
              borderRadius: spokeWidth / 2,
              backgroundColor: color,
              // The last spoke (the one in front as it turns) is the brightest
              opacity: 0.15 + 0.85 * (i / 11),
            }}
          />
        </View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: "center",
  },
});

import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { Theme, useStyles, useTheme } from "@/useTheme";

import { useLoop } from "./hooks";

// A small hourglass: the sand runs from the top bulb to the bottom one,
// then the glass turns over and it starts again.
//   <Hourglass />   or   <Hourglass size={40} />
//
// One loop (0 → 1, 2 s) drives everything:
//   0 – 0.8: the sand runs (top shrinks from its bottom edge, bottom grows)
//   0.8 – 1: the glass turns 180°
// When the loop jumps back to 0, a turned-over glass with a full bottom looks
// exactly like an upright one with a full top, so the jump can't be seen.
const SAND_PART = 0.8;

export default function Hourglass(props: { size?: number }) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const size = props.size ?? 32;
  const progress = useLoop(2000);

  const glassStyle = useAnimatedStyle(() => {
    const t = progress.value < SAND_PART ? 0 : (progress.value - SAND_PART) / (1 - SAND_PART);
    // "Smoothstep": starts and ends gently (a turn shouldn't be linear)
    const turn = t * t * (3 - 2 * t);
    return { transform: [{ rotate: `${turn * 180}deg` }] };
  });
  const topSand = useAnimatedStyle(() => ({
    transform: [{ scaleY: 1 - Math.min(progress.value / SAND_PART, 1) }],
  }));
  const bottomSand = useAnimatedStyle(() => ({
    transform: [{ scaleY: Math.min(progress.value / SAND_PART, 1) }],
  }));

  const bulb = { width: size * 0.56, height: size * 0.36, borderRadius: size * 0.14 };
  return (
    <Animated.View style={[styles.glass, { width: size, height: size }, glassStyle]} accessibilityRole="progressbar">
      <View style={[styles.cap, { width: size * 0.72 }]} />
      <View style={[styles.bulb, bulb]}>
        <Animated.View style={[styles.sand, { backgroundColor: colors.yellow }, topSand]} />
      </View>
      <View style={[styles.neck, { height: size * 0.06 }]} />
      <View style={[styles.bulb, bulb]}>
        <Animated.View style={[styles.sand, { backgroundColor: colors.yellow }, bottomSand]} />
      </View>
      <View style={[styles.cap, { width: size * 0.72 }]} />
    </Animated.View>
  );
}

function makeStyles({ colors }: Theme) {
  return StyleSheet.create({
    glass: {
      alignItems: "center",
      justifyContent: "center",
    },
    cap: {
      height: 3,
      borderRadius: 2,
      backgroundColor: colors.green,
    },
    bulb: {
      borderWidth: 2,
      borderColor: colors.green,
      overflow: "hidden",
    },
    neck: {
      width: 4,
      backgroundColor: colors.green,
    },
    // The sand fills its bulb and shrinks / grows from the bulb's bottom edge
    sand: {
      ...StyleSheet.absoluteFill,
      transformOrigin: "bottom",
    },
  });
}

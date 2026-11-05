import { LinearGradient } from "expo-linear-gradient";
import { DimensionValue, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useState } from "react";

import { easeInOut } from "@/motion";
import { Theme, useStyles, useTheme } from "@/useTheme";

import { useLoop, useShowAfter } from "./hooks";

// Grey lines standing in for text that's still loading. Two kinds:
//   <SkeletonShimmer lines={3} />  a light band sweeps across the lines
//   <SkeletonPulse lines={3} />    the lines gently fade in and out
//
// They show NOTHING for the first 250 ms (`delayMs`). Most Sarry screens load
// in 0.05–0.2 s, and a skeleton that flashes for a moment looks like more
// things popping. Only a real wait (a slow phone, a big list) shows one.

type SkeletonProps = {
  lines?: number; // default 3
  delayMs?: number; // default 250; 0 = show at once
};

// The lines get shorter, like a paragraph's last line
const WIDTHS: DimensionValue[] = ["100%", "86%", "62%"];

export function SkeletonShimmer(props: SkeletonProps) {
  const { colors, mode } = useTheme();
  const styles = useStyles(makeStyles);
  const show = useShowAfter(props.delayMs ?? 250);
  const [width, setWidth] = useState(0);
  const progress = useLoop(1300, { easing: easeInOut });
  // The band starts left of the lines and ends past their right edge
  const bandStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -BAND + progress.value * (width + BAND) }],
  }));
  // The band is a bit lighter than the grey (in dark mode, the border grey is)
  const shine = mode === "dark" ? colors.border : colors.card;

  if (!show) {
    return null;
  }
  return (
    <View style={styles.lines} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {lineList(props.lines).map((i) => (
        <View key={i} style={[styles.line, { width: WIDTHS[i % WIDTHS.length] }]}>
          {width > 0 ? (
            <Animated.View style={[styles.band, bandStyle]}>
              <LinearGradient
                colors={[colors.greyBg, shine, colors.greyBg]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          ) : null}
        </View>
      ))}
    </View>
  );
}

export function SkeletonPulse(props: SkeletonProps) {
  const styles = useStyles(makeStyles);
  const show = useShowAfter(props.delayMs ?? 250);
  const progress = useLoop(800, { easing: easeInOut, reverse: true });
  // Full → 55% → full ...
  const fadeStyle = useAnimatedStyle(() => ({ opacity: 1 - 0.45 * progress.value }));

  if (!show) {
    return null;
  }
  return (
    <Animated.View style={[styles.lines, fadeStyle]}>
      {lineList(props.lines).map((i) => (
        <View key={i} style={[styles.line, { width: WIDTHS[i % WIDTHS.length] }]} />
      ))}
    </Animated.View>
  );
}

// [0, 1, 2] for 3 lines
function lineList(lines: number | undefined) {
  const list: number[] = [];
  for (let i = 0; i < (lines ?? 3); i++) {
    list.push(i);
  }
  return list;
}

const BAND = 90; // the shine's width in px

function makeStyles({ colors }: Theme) {
  return StyleSheet.create({
    lines: {
      gap: 10,
      alignSelf: "stretch",
    },
    line: {
      height: 12,
      borderRadius: 6,
      backgroundColor: colors.greyBg,
      overflow: "hidden", // keeps the band inside the line
    },
    band: {
      position: "absolute",
      top: 0,
      bottom: 0,
      left: 0,
      width: BAND,
    },
  });
}

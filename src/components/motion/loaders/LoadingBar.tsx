import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { easeInOut, easeOut, MOVE_MS } from "@/motion";
import { useTheme } from "@/useTheme";

import { useLoop } from "./hooks";

// A thin loading bar, two ways:
//   <LoadingBar progress={0.4} />  you know how far along it is (0 to 1):
//                                  the fill slides to it
//   <LoadingBar />                 you don't: a short piece runs across, again and again
// (The app's ProgressBar animates its width; this one only uses transform,
// so it stays smooth even while JavaScript is busy saving.)
type LoadingBarProps = {
  progress?: number; // 0 – 1; leave out for "still working"
  height?: number; // default 4
};

export default function LoadingBar(props: LoadingBarProps) {
  const { colors } = useTheme();
  const height = props.height ?? 4;
  return (
    <View
      style={[styles.track, { height: height, borderRadius: height / 2, backgroundColor: colors.greyBg }]}
      accessibilityRole="progressbar"
    >
      {props.progress === undefined ? (
        <Running color={colors.green} />
      ) : (
        <Fill progress={props.progress} color={colors.green} />
      )}
    </View>
  );
}

// Full width, squeezed from the left edge: scaleX 0.4 = 40% full
function Fill(props: { progress: number; color: string }) {
  const scale = useSharedValue(0);
  useEffect(() => {
    const clamped = Math.max(0, Math.min(1, props.progress));
    scale.value = withTiming(clamped, { duration: MOVE_MS, easing: easeOut });
  }, [props.progress]);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleX: scale.value }] }));
  return <Animated.View style={[styles.fill, { backgroundColor: props.color }, style]} />;
}

// A piece 35% as wide as the bar, from off the left edge to off the right
function Running(props: { color: string }) {
  const [width, setWidth] = useState(0);
  const progress = useLoop(1100, { easing: easeInOut });
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: -width * 0.35 + progress.value * width * 1.35 }],
  }));
  return (
    <View style={StyleSheet.absoluteFill} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <Animated.View style={[styles.piece, { backgroundColor: props.color }, style]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: "100%",
    overflow: "hidden",
  },
  fill: {
    ...StyleSheet.absoluteFill,
    transformOrigin: "left",
  },
  piece: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: "35%",
    borderRadius: 999,
  },
});

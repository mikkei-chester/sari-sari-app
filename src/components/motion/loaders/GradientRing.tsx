import { useId } from "react";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";

import { useTheme } from "@/useTheme";

import { useLoop } from "./hooks";

// A ring that spins, with a green line that fades out along its length.
//   <GradientRing />   or   <GradientRing size={48} />
// How: a grey circle (the track) + a green arc drawn with strokeDasharray
// (one dash 70% of the way round, then a gap). The gradient fades the arc;
// the whole drawing spins (linear: a spin should keep the same speed).
const R = 20; // the circle's radius in the 48 × 48 drawing
const AROUND = 2 * Math.PI * R; // its length

export default function GradientRing(props: { size?: number }) {
  const { colors } = useTheme();
  const size = props.size ?? 36;
  // Every ring needs its own gradient name; useId gives a unique one
  // (without its ":" marks, which SVG names don't like)
  const gradientId = "ring" + useId().replace(/:/g, "");
  const progress = useLoop(900);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${progress.value * 360}deg` }] }));

  return (
    <Animated.View style={[{ width: size, height: size }, spin]} accessibilityRole="progressbar">
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colors.gradGreenFrom} stopOpacity={1} />
            <Stop offset="1" stopColor={colors.gradGreenTo} stopOpacity={0.15} />
          </LinearGradient>
        </Defs>
        <Circle cx={24} cy={24} r={R} stroke={colors.greyBg} strokeWidth={4} fill="none" />
        <Circle
          cx={24}
          cy={24}
          r={R}
          stroke={`url(#${gradientId})`}
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray={`${AROUND * 0.7} ${AROUND}`}
          fill="none"
        />
      </Svg>
    </Animated.View>
  );
}

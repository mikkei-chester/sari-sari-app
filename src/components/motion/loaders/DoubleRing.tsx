import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

import { useTheme } from "@/useTheme";

import { useLoop } from "./hooks";

// Two arcs, one inside the other, turning in opposite directions.
//   <DoubleRing />   or   <DoubleRing size={48} />
// Each arc is a circle with strokeDasharray (a 30% dash, then a gap); each
// sits in its own view that spins. Different speeds keep it from looking
// like one piece.
export default function DoubleRing(props: { size?: number }) {
  const { colors } = useTheme();
  const size = props.size ?? 40;
  const outer = useLoop(1000);
  const inner = useLoop(1500);
  const outerStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${outer.value * 360}deg` }] }));
  const innerStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${-inner.value * 360}deg` }] }));

  return (
    <View style={{ width: size, height: size }} accessibilityRole="progressbar">
      <Animated.View style={[StyleSheet.absoluteFill, outerStyle]}>
        <Arc size={size} radius={21} color={colors.green} opacity={1} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, innerStyle]}>
        <Arc size={size} radius={13} color={colors.green} opacity={0.45} />
      </Animated.View>
    </View>
  );
}

function Arc(props: { size: number; radius: number; color: string; opacity: number }) {
  const around = 2 * Math.PI * props.radius;
  return (
    <Svg width={props.size} height={props.size} viewBox="0 0 48 48">
      <Circle
        cx={24}
        cy={24}
        r={props.radius}
        stroke={props.color}
        strokeOpacity={props.opacity}
        strokeWidth={3.5}
        strokeLinecap="round"
        strokeDasharray={`${around * 0.3} ${around}`}
        fill="none"
      />
    </Svg>
  );
}

import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

// A small "live" dot with a soft ring that keeps growing and fading, like a
// heartbeat (idea: rnui.dev "Online Pulse"; built with Reanimated only).
//   <PulseDot color="#7dda9c" />
type PulseDotProps = {
  color: string;
  size?: number; // the dot itself (default 8)
};

export default function PulseDot(props: PulseDotProps) {
  const size = props.size ?? 8;
  // 0 → 1 over and over: the ring's grow + fade
  const progress = useSharedValue(0);

  useEffect(() => {
    // withRepeat(animation, -1) = repeat forever; false = start over each time
    progress.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.out(Easing.ease) }), -1, false);
  }, []);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: 0.6 * (1 - progress.value), // fades out as it grows
    transform: [{ scale: 1 + progress.value * 1.8 }],
  }));

  return (
    <View style={{ width: size, height: size }}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { borderRadius: size / 2, backgroundColor: props.color },
          ringStyle,
        ]}
      />
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: props.color }} />
    </View>
  );
}

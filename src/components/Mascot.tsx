import { useEffect } from "react";
import { Image, StyleProp, ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

// Sarry the Tindera, the app's mascot ([[Mascot - Sarry the Tindera]]).
// Shown only at the right moments: welcome, empty lists, celebrations.
//   <Mascot pose="hello" size={140} bounce />
//
// The pictures are 512 × 512 PNGs in assets/mascot/ (~20 KB each), made
// from design/mascot/sarry-pose-sheet-chatgpt.png.
export type MascotPose = "hello" | "happy" | "thinking" | "sleeping" | "celebrate" | "head";

// require() needs a fixed file name, so every pose is listed here once
const POSES: Record<MascotPose, number> = {
  hello: require("../../assets/mascot/sarry-hello.png"),
  happy: require("../../assets/mascot/sarry-happy.png"),
  thinking: require("../../assets/mascot/sarry-thinking.png"),
  sleeping: require("../../assets/mascot/sarry-sleeping.png"),
  celebrate: require("../../assets/mascot/sarry-celebrate.png"),
  head: require("../../assets/mascot/sarry-head.png"),
};

type MascotProps = {
  pose: MascotPose;
  size?: number; // width and height in px (default 120)
  bounce?: boolean; // a gentle up-and-down, like she's breathing
  style?: StyleProp<ViewStyle>;
};

export default function Mascot(props: MascotProps) {
  const size = props.size ?? 120;
  // How far up she is right now (0 = resting)
  const lift = useSharedValue(0);

  useEffect(() => {
    if (!props.bounce) {
      return;
    }
    // Up 4 px and back down, forever, slowly. Reanimated skips this by itself
    // when the phone's "Remove animations" is on (ReduceMotion.System).
    lift.value = withRepeat(
      withSequence(
        withTiming(-4, { duration: 900, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 900, easing: Easing.inOut(Easing.quad) })
      ),
      -1 // -1 = repeat forever
    );
  }, [props.bounce]);

  const bounceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: lift.value }],
  }));

  return (
    <Animated.View style={[{ width: size, height: size }, bounceStyle, props.style]}>
      <Image
        source={POSES[props.pose]}
        style={{ width: size, height: size }}
        resizeMode="contain"
        // Screen readers skip her: she's decoration, the text next to her says it all
        accessible={false}
      />
    </Animated.View>
  );
}

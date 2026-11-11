import { useEffect } from "react";
import { StyleSheet, Text } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { easeOutStrong } from "@/motion";
import { fonts } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// A small green pill ("−1", "+₱15", "+12") that floats up and fades away, like the
// points in a game, right where you tapped to sell. Several quick taps =
// several pills. It never blocks anything (taps go through it).
//
//   const [floats, setFloats] = useState<number[]>([]);   // one id per pill
//   {floats.map((id) => (
//     <FloatUp key={id} text="−1" onDone={() => setFloats((list) => list.filter((f) => f !== id))} />
//   ))}
//
// `progress` goes 0 → 1 in 0.65 s: the pill grows to full size in the first
// moment, rises 30 px the whole time, and fades out in the last 40%.
//
// sink: the opposite way, for an UNDO: a grey pill comes in from 30 px above
// and sinks back into the card (the sale going back where it came from).
const DURATION_MS = 650;

type FloatUpProps = {
  text: string;
  onDone: () => void;
  sink?: boolean;
};

export default function FloatUp(props: FloatUpProps) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const progress = useSharedValue(0);
  const sink = props.sink === true;

  useEffect(() => {
    progress.value = withTiming(1, { duration: DURATION_MS, easing: easeOutStrong });
    // When it's gone, tell the card so it can forget this pill
    const timer = setTimeout(props.onDone, DURATION_MS + 50);
    return () => clearTimeout(timer);
  }, []);

  const style = useAnimatedStyle(() => {
    const p = progress.value;
    const opacity = p < 0.6 ? 1 : 1 - (p - 0.6) / 0.4;
    const scale = p < 0.15 ? 0.85 + p : 1;
    // Up: 0 → −30 px. Sink: −30 → 0 px (into the card).
    const y = sink ? -30 * (1 - p) : -30 * p;
    return { opacity: opacity, transform: [{ translateY: y }, { scale: scale }] };
  });

  return (
    <Animated.View
      style={[styles.pill, { backgroundColor: sink ? colors.greyBg : colors.green }, style]}
      pointerEvents="none"
    >
      {/* Undo's pill is soft grey with normal text (readable in dark mode too) */}
      <Text style={[styles.text, { color: sink ? colors.text : colors.white }]}>{props.text}</Text>
    </Animated.View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    pill: {
      position: "absolute",
      alignSelf: "center",
      top: "30%",
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: 999,
    },
    text: {
      fontSize: font(15),
      fontFamily: fonts.money,
      color: colors.white,
    },
  });
}

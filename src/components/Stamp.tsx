import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import Animated, { Easing, Keyframe, useReducedMotion } from "react-native-reanimated";

import { fonts } from "@/theme";
import { useTheme } from "@/useTheme";

// A tilted rubber-stamp mark (e.g. "BAYAD", "TAMA", "SUKI").
// Thumps cleanly onto a receipt or summary card (no wobble, skipped when
// "Remove animations" is on).
type StampProps = {
  label: string;
  tone?: "green" | "purple" | "orange";
  delayMs?: number;
  style?: StyleProp<ViewStyle>;
};

const stampIn = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 1.35 }, { rotate: "-14deg" }] },
  100: {
    opacity: 0.88,
    transform: [{ scale: 1 }, { rotate: "-9deg" }],
    easing: Easing.out(Easing.cubic),
  },
}).duration(200);

export default function Stamp(props: StampProps) {
  const { colors, font } = useTheme();
  const reduceMotion = useReducedMotion();

  let ink = colors.green;
  if (props.tone === "purple") {
    ink = colors.purple;
  } else if (props.tone === "orange") {
    ink = colors.orange;
  }

  const entering = reduceMotion ? undefined : stampIn.delay(props.delayMs ?? 180);

  return (
    <Animated.View
      entering={entering}
      pointerEvents="none"
      accessibilityElementsHidden
      style={[
        styles.outer,
        { borderColor: ink },
        // Reduced motion: render straight at its final angle & opacity
        reduceMotion ? styles.rest : null,
        props.style,
      ]}
    >
      <View style={[styles.inner, { borderColor: ink }]}>
        <Text style={[styles.text, { color: ink, fontSize: font(11) }]}>{props.label}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outer: {
    borderWidth: 1.8,
    borderRadius: 6,
    padding: 2,
    transform: [{ rotate: "-9deg" }],
    opacity: 0.88,
  },
  rest: {
    opacity: 0.88,
  },
  inner: {
    borderWidth: 1,
    borderRadius: 4,
    borderStyle: "dashed",
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  text: {
    fontFamily: fonts.title,
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
});

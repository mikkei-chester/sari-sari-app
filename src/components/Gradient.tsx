import { LinearGradient } from "expo-linear-gradient";
import { ReactNode } from "react";
import { StyleProp, ViewStyle } from "react-native";

import { useTheme } from "@/useTheme";

// A box filled with a soft diagonal gradient (top-left light → bottom-right
// deep), for the hero cards and main buttons. The colors come from the theme,
// so dark mode has its own.
//   <Gradient tone="green" style={styles.card}>...</Gradient>
// Uses expo-linear-gradient (Expo's own; works in Expo Go).
// "night": a deep green glow fading into the dark background, for a whole
// screen in dark mode (the bright green there looked harsh under a dark card)
type GradientProps = {
  tone: "green" | "purple" | "night";
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

export default function Gradient(props: GradientProps) {
  const { colors } = useTheme();
  // `as const` = exactly two colors, which LinearGradient's type asks for
  let stops = [colors.gradGreenFrom, colors.gradGreenTo] as const;
  if (props.tone === "purple") {
    stops = [colors.gradPurpleFrom, colors.gradPurpleTo] as const;
  } else if (props.tone === "night") {
    stops = [colors.greenBg, colors.background] as const;
  }
  return (
    <LinearGradient colors={stops} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={props.style}>
      {props.children}
    </LinearGradient>
  );
}

import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet } from "react-native";

import { useTheme } from "@/useTheme";

// The soft mint glow behind every screen's top bar, fading into the page
// color, like Home's top ([[Soft mint glow on the top and tab bar]]).
// Used as `headerBackground` in src/app/_layout.tsx and (tabs)/_layout.tsx.
export default function HeaderGlow() {
  const { colors } = useTheme();
  return (
    <LinearGradient
      pointerEvents="none"
      colors={[colors.glowTop, colors.background]}
      locations={[0.15, 1]}
      style={StyleSheet.absoluteFill}
    />
  );
}

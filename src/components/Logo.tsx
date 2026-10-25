import { Image } from "react-native";

import { useTheme } from "@/useTheme";

// The "Sarry" logo: Sarry's face in a green badge + the word "Sarry"
// (Baloo 2). One symbol everywhere: the same face as the app icon (picked
// 2026-10-25; made by design/scripts/make-face-logo.mjs). Two pictures: the
// light one has a dark green word, the dark-mode one a brighter green word.
type LogoProps = {
  size?: number; // the height of the letters, in pixels (default 24)
};

const LIGHT = require("../../assets/images/sarry-logo-light.png");
const DARK = require("../../assets/images/sarry-logo-dark.png");
const RATIO = 729 / 240; // the pictures' width ÷ height

export default function Logo(props: LogoProps) {
  const { mode } = useTheme();
  const size = props.size ?? 24;
  // The badge is taller than the letters, so the picture is taller than `size`
  const height = size * 2.1;

  return (
    <Image
      source={mode === "dark" ? DARK : LIGHT}
      style={{ width: height * RATIO, height: height }}
      resizeMode="contain"
      accessibilityRole="image"
      accessibilityLabel="Sarry"
    />
  );
}

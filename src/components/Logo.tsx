import { Image } from "react-native";

import { useTheme } from "@/useTheme";

// The "Sarry" logo: a hanging green price tag with a yellow ₱ + the word
// "Sarry" in a rounded bold font (made with ChatGPT from our brief, 2026-10-23;
// sources in design/logo/). Two pictures: the light one has a dark green
// word, the dark-mode one a brighter green word, so it's readable on both.
type LogoProps = {
  size?: number; // the height of the letters, in pixels (default 24)
};

const LIGHT = require("../../assets/images/sarry-logo-light.png");
const DARK = require("../../assets/images/sarry-logo-dark.png");
const RATIO = 729 / 240; // the pictures' width ÷ height

export default function Logo(props: LogoProps) {
  const { mode } = useTheme();
  const size = props.size ?? 24;
  // The tag hangs higher than the letters, so the picture is taller than `size`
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

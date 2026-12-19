import { View } from "react-native";
import Svg, { ClipPath, Defs, G, Path, Rect } from "react-native-svg";

import { Colors, darkColors, lightColors } from "@/theme";
import { ThemeSetting } from "@/useTheme";

// A tiny Sarry screen in the theme's real colors (Settings → Look): light,
// dark, or half and half for "System". It stretches to its tile's width.
function TinyScreen({ colors }: { colors: Colors }) {
  return (
    <>
      <Rect width={84} height={62} fill={colors.background} />
      <Rect x={7} y={7} width={26} height={5} rx={2.5} fill={colors.textMuted} />
      <Rect x={7} y={17} width={70} height={17} rx={5} fill={colors.green} />
      <Rect x={13} y={23} width={24} height={5} rx={2.5} fill={colors.white} />
      <Rect x={7} y={39} width={32} height={16} rx={5} fill={colors.card} />
      <Rect x={45} y={39} width={32} height={16} rx={5} fill={colors.card} />
      <Rect x={12} y={45} width={18} height={4} rx={2} fill={colors.textMuted} />
      <Rect x={50} y={45} width={18} height={4} rx={2} fill={colors.textMuted} />
    </>
  );
}

export default function ThemePicture({ theme }: { theme: ThemeSetting }) {
  return (
    <View style={{ width: "100%", aspectRatio: 84 / 62, borderRadius: 8, overflow: "hidden" }}>
      <Svg width="100%" height="100%" viewBox="0 0 84 62">
        <TinyScreen colors={theme === "dark" ? darkColors : lightColors} />
        {theme === "system" ? (
          <>
            {/* The dark one again on top, cut to the bottom-right triangle */}
            <Defs>
              <ClipPath id="darkHalf">
                <Path d="M84 0V62H0Z" />
              </ClipPath>
            </Defs>
            <G clipPath="url(#darkHalf)">
              <TinyScreen colors={darkColors} />
            </G>
          </>
        ) : null}
      </Svg>
    </View>
  );
}

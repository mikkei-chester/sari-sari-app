import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useMemo } from "react";
import { ColorValue } from "react-native";
import { SvgAst } from "react-native-svg";

import { SARRY_MARKS } from "@/icons/sarryMarks";
import { parsedSvg } from "@/svgCache";
import { useTheme } from "@/useTheme";

// The app's small icons, drawn in Sarry's style (src/icons/sarryMarks.ts:
// round thick line + soft fill, in the color the screen gives).
//   <Icon name="share" size={22} color={colors.white} />
// The names are MaterialIcons names (https://icons.expo.fyi, "MaterialIcons"),
// so a typo is still a red TypeScript error. A name with no Sarry drawing
// yet falls back to the plain Material icon.

// "One of the names in MaterialIcons' list"
export type MIconName = keyof typeof MaterialIcons.glyphMap;

type IconProps = {
  name: MIconName;
  size?: number; // default 22
  color?: ColorValue;
};

export default function Icon(props: IconProps) {
  const { colors } = useTheme();
  const size = props.size ?? 22;
  const color = props.color !== undefined ? String(props.color) : colors.text;
  const body = SARRY_MARKS[props.name];

  // useMemo: build the SVG text only when the icon or its color changes
  const xml = useMemo(() => {
    if (body === undefined) {
      return null;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${body.split("{C}").join(color)}</svg>`;
  }, [body, color]);

  if (xml === null) {
    return <MaterialIcons name={props.name} size={size} color={props.color} />;
  }
  return <SvgAst ast={parsedSvg(xml)} override={{ width: size, height: size }} />;
}

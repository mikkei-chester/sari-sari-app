import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { ColorValue } from "react-native";

// The app's icons, FILLED (solid) Material icons, like the Stitch designs.
// (The older Ionicons "-outline" icons looked too thin.) No install needed:
// MaterialIcons comes with @expo/vector-icons, like Ionicons.
//   <Icon name="qr-code-scanner" size={22} color={colors.white} />
// Names: https://icons.expo.fyi (choose "MaterialIcons").

// "One of the names in MaterialIcons' list": a typo is a red TypeScript error
export type MIconName = keyof typeof MaterialIcons.glyphMap;

type IconProps = {
  name: MIconName;
  size?: number; // default 22
  color?: ColorValue;
};

export default function Icon(props: IconProps) {
  return <MaterialIcons name={props.name} size={props.size ?? 22} color={props.color} />;
}

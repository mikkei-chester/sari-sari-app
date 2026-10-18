import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleProp, StyleSheet, Text, ViewStyle } from "react-native";

import { colors, radius } from "@/theme";

// The name of any Ionicons icon, e.g. "cart-outline".
// `keyof typeof Ionicons.glyphMap` = "one of the names in Ionicons' list",
// so a typo in an icon name is a red TypeScript error.
export type IconName = keyof typeof Ionicons.glyphMap;

// The app's one button. Every screen uses it, so all buttons have the same
// shape, size and touch area.
//   <Button title="Sell 1" color="green" onPress={...} />
//   <Button title="Cancel" color="grey" outline small onPress={...} />
type ButtonProps = {
  title: string;
  onPress: () => void;
  icon?: IconName; // optional icon in front of the title
  // Which color, by its job (see src/theme.ts). Default: blue
  color?: "green" | "blue" | "red" | "purple" | "orange" | "grey";
  size?: "big" | "normal" | "small"; // default: normal
  outline?: boolean; // white inside with a colored border (less important actions)
  disabled?: boolean; // grey and can't be pressed
  // Extra layout from the screen, e.g. { flex: 1 } or { marginLeft: 8 }.
  // StyleProp<ViewStyle> = "any style a View accepts" (one style or a list).
  style?: StyleProp<ViewStyle>;
};

// The real color for each name
const colorValues = {
  green: colors.green,
  blue: colors.blue,
  red: colors.red,
  purple: colors.purple,
  orange: colors.orange,
  grey: colors.textMuted,
};

export default function Button(props: ButtonProps) {
  const color = props.disabled ? colors.disabled : colorValues[props.color ?? "blue"];
  // `??` = "if the left side is null or undefined, use the right side".
  // So a button without `size` is "normal".
  const size = props.size ?? "normal";

  return (
    <Pressable
      onPress={props.onPress}
      disabled={props.disabled}
      // `pressed` is true while a finger is on the button: fade it a little,
      // so the user sees the tap worked
      style={({ pressed }) => [
        styles.base,
        size === "big" ? styles.big : null,
        size === "small" ? styles.small : null,
        props.outline
          ? { backgroundColor: colors.white, borderColor: color }
          : { backgroundColor: color, borderColor: color },
        pressed ? styles.pressed : null,
        props.style,
      ]}
    >
      {props.icon !== undefined ? (
        <Ionicons
          name={props.icon}
          size={size === "big" ? 22 : 18}
          color={props.outline ? color : colors.white}
          style={props.title !== "" ? styles.icon : null}
        />
      ) : null}
      <Text
        style={[
          styles.text,
          size === "big" ? styles.bigText : null,
          size === "small" ? styles.smallText : null,
          { color: props.outline ? color : colors.white },
        ]}
      >
        {props.title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 44, // big enough for a thumb
    paddingHorizontal: 14,
    borderRadius: radius.medium,
    borderWidth: 2,
    flexDirection: "row", // icon and title side by side
    alignItems: "center",
    justifyContent: "center",
  },
  big: {
    minHeight: 56,
    paddingHorizontal: 18,
  },
  small: {
    minHeight: 36,
    paddingHorizontal: 10,
  },
  icon: {
    marginRight: 6,
  },
  pressed: {
    opacity: 0.6,
  },
  text: {
    fontSize: 16,
    fontWeight: "bold",
    textAlign: "center",
  },
  bigText: {
    fontSize: 19,
  },
  smallText: {
    fontSize: 14,
  },
});

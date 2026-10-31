import Ionicons from "@expo/vector-icons/Ionicons";
import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";

import Gradient from "@/components/Gradient";
import Icon, { MIconName } from "@/components/Icon";
import PressableScale from "@/components/PressableScale";
import SarryIcon from "@/components/SarryIcon";
import { CartoonIconName } from "@/icons/cartoonIcons";
import { fonts, minTap, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// The name of any Ionicons icon, e.g. "cart-outline".
// `keyof typeof Ionicons.glyphMap` = "one of the names in Ionicons' list",
// so a typo in an icon name is a red TypeScript error.
export type IconName = keyof typeof Ionicons.glyphMap;

// The app's one button. Every screen uses it, so all buttons have the same
// shape, size and touch area (at least 48 px tall, Design Brief).
//   <Button title="Sell 1" color="green" onPress={...} />
//   <Button title="Cancel" color="grey" outline size="small" onPress={...} />
// One obvious main action per screen: make THAT one size="big" and filled;
// the others outline.
type ButtonProps = {
  title: string;
  onPress: () => void;
  icon?: IconName; // optional icon in front of the title (the title is always shown too)
  mIcon?: MIconName; // OR a filled Material icon (the new look); use one or the other
  // OR Sarry's cartoon icon, the SAME one Home's tiles use for that thing
  // (utang, scan, receipts, restock…), so a thing looks the same everywhere.
  // On a filled button it sits on a small white disc so its colors show.
  cartoon?: CartoonIconName;
  // Which color, by its job (see src/theme.ts). Default: blue
  color?: "green" | "blue" | "red" | "purple" | "orange" | "grey";
  size?: "big" | "normal" | "small"; // default: normal
  outline?: boolean; // card-colored inside with a colored border (less important actions)
  // On a colored background (the receipt): "solid" = white with green words,
  // the main button; "ghost" = see-through with white words and border
  onColor?: "solid" | "ghost";
  disabled?: boolean; // grey and can't be pressed
  // Extra layout from the screen, e.g. { flex: 1 } or { marginLeft: 8 }.
  // StyleProp<ViewStyle> = "any style a View accepts" (one style or a list).
  style?: StyleProp<ViewStyle>;
  // What a screen reader says. Default: the title
  accessibilityLabel?: string;
};

export default function Button(props: ButtonProps) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);

  // The real color for each name (from the theme, so it changes in dark mode)
  const colorValues = {
    green: colors.green,
    blue: colors.blue,
    red: colors.red,
    purple: colors.purple,
    orange: colors.orange,
    grey: colors.textMuted,
  };
  const color = props.disabled ? colors.disabled : colorValues[props.color ?? "blue"];
  // `??` = "if the left side is null or undefined, use the right side".
  // So a button without `size` is "normal".
  const size = props.size ?? "normal";
  let textColor = props.outline ? color : colors.white;
  if (props.onColor === "solid") {
    textColor = colors.green;
  } else if (props.onColor === "ghost") {
    textColor = colors.white;
  }
  // Filled green / purple buttons get a soft gradient behind the label
  const gradientTone =
    !props.outline && !props.disabled && props.onColor === undefined && (props.color === "green" || props.color === "purple")
      ? props.color
      : null;

  return (
    <PressableScale
      onPress={props.onPress}
      soft={size === "big"} // the main button of a screen feels soft and heavy
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel ?? props.title}
      style={[
        styles.base,
        size === "big" ? styles.big : null,
        size === "small" ? styles.small : null,
        props.outline
          ? { backgroundColor: colors.card, borderColor: color }
          : { backgroundColor: color, borderColor: gradientTone !== null ? "transparent" : color },
        gradientTone !== null ? styles.clip : null,
        props.onColor === "solid" ? { backgroundColor: colors.white, borderColor: colors.white } : null,
        props.onColor === "ghost" ? { backgroundColor: "transparent", borderColor: colors.white } : null,
        props.style,
      ]}
    >
      {gradientTone !== null ? <Gradient tone={gradientTone} style={StyleSheet.absoluteFill} /> : null}
      {props.mIcon !== undefined ? (
        <View style={props.title !== "" ? styles.icon : null}>
          <Icon name={props.mIcon} size={font(size === "big" ? 22 : size === "small" ? 16 : 19)} color={textColor} />
        </View>
      ) : null}
      {props.cartoon !== undefined ? (
        <View
          style={[
            props.outline ? null : styles.cartoonDisc,
            props.title !== "" ? styles.icon : null,
          ]}
        >
          <SarryIcon name={props.cartoon} size={font(size === "big" ? 22 : size === "small" ? 17 : 19)} />
        </View>
      ) : null}
      {props.icon !== undefined ? (
        <Ionicons
          name={props.icon}
          size={font(size === "big" ? 20 : size === "small" ? 15 : 17)}
          color={textColor}
          style={props.title !== "" ? styles.icon : null}
        />
      ) : null}
      <Text
        style={[
          styles.text,
          size === "big" ? styles.bigText : null,
          size === "small" ? styles.smallText : null,
          { color: textColor },
        ]}
      >
        {props.title}
      </Text>
    </PressableScale>
  );
}

// The styles, made from the theme (see useStyles in src/useTheme.tsx)
function makeStyles({ font }: Theme) {
  return StyleSheet.create({
    base: {
      // 42 tall to look at; PressableScale's hitSlop adds 6 on each side,
      // so the TAP area is still 48+ (Design Brief)
      minHeight: minTap - 6,
      paddingHorizontal: 14,
      borderRadius: radius.medium,
      borderWidth: 1.5,
      flexDirection: "row", // icon and title side by side
      alignItems: "center",
      justifyContent: "center",
    },
    big: {
      minHeight: 50,
      paddingHorizontal: 18,
    },
    small: {
      // Looks small; still easy to tap (hitSlop)
      minHeight: 34,
      paddingHorizontal: 10,
    },
    icon: {
      marginRight: 6,
    },
    cartoonDisc: {
      padding: 2,
      borderRadius: 999,
      backgroundColor: "rgba(255, 255, 255, 0.92)",
    },
    clip: {
      overflow: "hidden", // keeps the gradient inside the rounded corners
    },
    text: {
      fontSize: font(14),
      fontFamily: fonts.label, // Plus Jakarta Sans SemiBold (Stitch design)
      textAlign: "center",
    },
    bigText: {
      fontSize: font(16),
    },
    smallText: {
      fontSize: font(13),
    },
  });
}

import { StyleProp, StyleSheet, Text, TextStyle } from "react-native";

import { fonts } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// A small rounded label, e.g. "Low", "GCash", "30+ days", "loose".
//   <Badge text="Low" tone="red" />
type BadgeProps = {
  text: string;
  // Which color, by its job. Default: grey
  tone?: "green" | "blue" | "red" | "purple" | "orange" | "grey";
  style?: StyleProp<TextStyle>; // a Badge is a Text, so it takes text styles
};

export default function Badge(props: BadgeProps) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);

  // Each tone = a light background + a strong text color
  const tones = {
    green: { background: colors.greenBg, text: colors.green },
    blue: { background: colors.blueBg, text: colors.blue },
    red: { background: colors.redBg, text: colors.red },
    purple: { background: colors.purpleBg, text: colors.purple },
    orange: { background: colors.yellowBg, text: colors.orange },
    grey: { background: colors.greyBg, text: colors.textSoft },
  };
  const tone = tones[props.tone ?? "grey"];

  return (
    <Text
      style={[styles.badge, { backgroundColor: tone.background, color: tone.text }, props.style]}
    >
      {props.text}
    </Text>
  );
}

function makeStyles({ font }: Theme) {
  return StyleSheet.create({
    badge: {
      alignSelf: "flex-start", // only as wide as its text
      fontSize: font(12),
      fontFamily: fonts.label,
      paddingVertical: 2,
      paddingHorizontal: 10,
      borderRadius: 999, // fully round ends
      overflow: "hidden", // so the round corners show on Android
    },
  });
}

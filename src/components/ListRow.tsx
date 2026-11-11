import Ionicons from "@expo/vector-icons/Ionicons";
import { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { IconName } from "@/components/Button";
import Icon from "@/components/Icon";
import PressableScale from "@/components/PressableScale";
import { fonts } from "@/theme";
import SarryIcon from "@/components/SarryIcon";
import { CartoonIconName } from "@/icons/cartoonIcons";
import { Theme, useStyles, useTheme } from "@/useTheme";

// One row of a list inside a Card: an icon in a colored circle, a title,
// a small line under it, and something on the right (a value or a › arrow).
//   <ListRow icon="cloud-upload-outline" tone="blue" title="Backup & restore"
//            subtitle="Save everything to a file" onPress={...} />
// Old icon → Sarry's cartoon twin. A row whose icon is in this list shows the
// cartoon icon (same style as the tabs and tiles); the rest keep the old one.
const CARTOON_TWIN: Partial<Record<IconName, CartoonIconName>> = {
  "grid-outline": "catalogue",
  "star-outline": "star",
  "search-outline": "search",
  "phone-portrait-outline": "phone",
  "sunny-outline": "sun",
  "moon-outline": "close-day",
  "text-outline": "text-size",
  "language-outline": "language",
  "cloud-done-outline": "backup",
  "cloud-upload-outline": "backup",
  "lock-closed-outline": "pin-lock",
  "school-outline": "tour",
  "map-outline": "checklist",
  "camera-outline": "camera",
};

type ListRowProps = {
  title: string;
  subtitle?: string;
  icon?: IconName;
  tone?: "green" | "blue" | "red" | "purple" | "orange" | "grey"; // the icon's color
  leading?: ReactNode; // replaces the icon circle (e.g. the wallet badge)
  accessibilityLabel?: string; // what a screen reader says (default: title + subtitle)
  right?: ReactNode; // e.g. <Text>₱120.00</Text>; without it (and with onPress): a › arrow
  onPress?: () => void;
  onLongPress?: () => void;
  last?: boolean; // the last row in a card has no line under it
};

export default function ListRow(props: ListRowProps) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);

  const tones = {
    green: { background: colors.greenBg, icon: colors.green },
    blue: { background: colors.blueBg, icon: colors.blue },
    red: { background: colors.redBg, icon: colors.red },
    purple: { background: colors.purpleBg, icon: colors.purple },
    orange: { background: colors.yellowBg, icon: colors.orange },
    grey: { background: colors.greyBg, icon: colors.textSoft },
  };
  const tone = tones[props.tone ?? "grey"];

  // The inside of the row is the same whether it can be tapped or not
  const inside = (
    <>
      {props.leading !== undefined ? props.leading : null}
      {props.leading === undefined && props.icon !== undefined ? (
        <View style={[styles.iconCircle, { backgroundColor: tone.background }]}>
          {CARTOON_TWIN[props.icon] !== undefined ? (
            <SarryIcon name={CARTOON_TWIN[props.icon]!} size={font(26)} />
          ) : (
            <Ionicons name={props.icon} size={font(20)} color={tone.icon} />
          )}
        </View>
      ) : null}
      <View style={styles.texts}>
        <Text style={styles.title}>{props.title}</Text>
        {props.subtitle !== undefined ? <Text style={styles.subtitle}>{props.subtitle}</Text> : null}
      </View>
      {props.right !== undefined ? props.right : null}
      {props.right === undefined && props.onPress !== undefined ? (
        <Icon name="chevron-right" size={font(20)} color={colors.textMuted} />
      ) : null}
    </>
  );

  const rowStyle = [styles.row, props.last ? null : styles.line];

  if (props.onPress !== undefined || props.onLongPress !== undefined) {
    return (
      <PressableScale
        style={rowStyle}
        ripple="rgba(27, 127, 75, 0.12)" // a faint green ripple from the finger
        onPress={props.onPress}
        onLongPress={props.onLongPress}
        accessibilityLabel={
          props.accessibilityLabel !== undefined
            ? props.accessibilityLabel
            : props.subtitle !== undefined
              ? `${props.title}. ${props.subtitle}`
              : props.title
        }
      >
        {inside}
      </PressableScale>
    );
  }
  return <View style={rowStyle}>{inside}</View>;
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      minHeight: 56,
      paddingVertical: 10,
    },
    line: {
      borderBottomWidth: 1,
      borderBottomColor: colors.dividerLight,
    },
    iconCircle: {
      width: 42,
      height: 42,
      borderRadius: 21,
      alignItems: "center",
      justifyContent: "center",
    },
    texts: {
      flex: 1,
    },
    title: {
      fontSize: font(16),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
    },
    subtitle: {
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginTop: 2,
    },
  });
}

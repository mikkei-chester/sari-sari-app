import { StyleSheet, Text, View } from "react-native";

import Icon from "@/components/Icon";
import PressableScale from "@/components/PressableScale";
import SarryIcon from "@/components/SarryIcon";
import { CartoonIconName } from "@/icons/cartoonIcons";
import { fonts } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// One row on the More screen (and on Help & fixes): its cartoon, its name,
// one line about it, and maybe a warning line or a small on / off on the right.
// Put rows inside a `MoreCard` so they sit on one white card with lines between.
type Props = {
  cartoon: CartoonIconName;
  title: string;
  description: string;
  status?: string; // a dot and a short line, e.g. "Never backed up"
  statusTone?: "red" | "green";
  right?: string; // e.g. "On"
  last?: boolean; // the last row in a card has no line under it
  onPress: () => void;
};

export default function MoreRow(props: Props) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const statusColor = props.statusTone === "green" ? colors.green : colors.red;
  return (
    <PressableScale
      style={[styles.row, props.last ? null : styles.rowLine]}
      onPress={props.onPress}
      accessibilityRole="button"
      accessibilityLabel={`${props.title}. ${props.description}${props.status !== undefined ? ". " + props.status : ""}`}
    >
      <View style={styles.rowIcon}>
        <SarryIcon name={props.cartoon} size={font(24)} />
      </View>
      <View style={styles.flex1}>
        <Text style={styles.rowTitle}>{props.title}</Text>
        <Text style={styles.rowDescription}>{props.description}</Text>
        {props.status !== undefined ? (
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <Text style={[styles.statusText, { color: statusColor }]}>{props.status}</Text>
          </View>
        ) : null}
      </View>
      {props.right !== undefined ? <Text style={styles.rowRight}>{props.right}</Text> : null}
      <Icon name="chevron-right" size={font(20)} color={colors.textMuted} />
    </PressableScale>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    flex1: {
      flex: 1,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      minHeight: 60,
      paddingVertical: 10,
    },
    rowLine: {
      borderBottomWidth: 1,
      borderBottomColor: colors.divider,
    },
    rowIcon: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: colors.greyBg,
      alignItems: "center",
      justifyContent: "center",
    },
    rowTitle: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
    },
    rowDescription: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginTop: 1,
    },
    statusRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      marginTop: 3,
    },
    statusDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
    },
    statusText: {
      flex: 1,
      fontSize: font(11),
      fontFamily: fonts.label,
    },
    rowRight: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.green,
      backgroundColor: colors.greenBg,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 999,
      overflow: "hidden",
    },
  });
}

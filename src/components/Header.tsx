import { StyleSheet, Text, View } from "react-native";

import PressableScale from "@/components/PressableScale";
import { fonts } from "@/theme";
import { Theme, useStyles } from "@/useTheme";

// A heading above a group of cards, e.g. "MONEY" or "History",
// with an optional link on the right ("See all ›").
//   <Header title="Restore" />
//   <Header title="Best-sellers" actionLabel="See all" onAction={...} />
type HeaderProps = {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
};

export default function Header(props: HeaderProps) {
  const styles = useStyles(makeStyles);

  return (
    <View style={styles.row} accessibilityRole="header">
      <Text style={styles.title}>{props.title}</Text>
      {props.actionLabel !== undefined && props.onAction !== undefined ? (
        <PressableScale style={styles.action} onPress={props.onAction} accessibilityLabel={props.actionLabel}>
          <Text style={styles.actionText}>{props.actionLabel} ›</Text>
        </PressableScale>
      ) : null}
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 14,
      marginBottom: 6,
      marginHorizontal: 4,
    },
    title: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textSoft,
      letterSpacing: 1,
      textTransform: "uppercase",
    },
    action: {
      minHeight: 40,
      justifyContent: "center",
      paddingHorizontal: 4,
    },
    actionText: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.green,
    },
  });
}

import Ionicons from "@expo/vector-icons/Ionicons";
import { StyleSheet, Text, View } from "react-native";

import Button, { IconName } from "@/components/Button";
import { Theme, useStyles, useTheme } from "@/useTheme";

// What a list shows when it has nothing in it yet: a big icon, a short
// title, one line of help, and maybe a button to add the first one.
//   <EmptyState icon="people-outline" title="No utang yet"
//               message="Customers who owe you show up here."
//               actionLabel="New customer" onAction={...} />
type EmptyStateProps = {
  icon: IconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export default function EmptyState(props: EmptyStateProps) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);

  return (
    <View style={styles.box}>
      <View style={styles.circle}>
        <Ionicons name={props.icon} size={font(34)} color={colors.textMuted} />
      </View>
      <Text style={styles.title}>{props.title}</Text>
      {props.message !== undefined ? <Text style={styles.message}>{props.message}</Text> : null}
      {props.actionLabel !== undefined && props.onAction !== undefined ? (
        <Button title={props.actionLabel} color="green" onPress={props.onAction} style={styles.button} />
      ) : null}
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    box: {
      alignItems: "center",
      paddingVertical: 28,
      paddingHorizontal: 20,
    },
    circle: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: colors.greyBg,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 12,
    },
    title: {
      fontSize: font(17),
      fontWeight: "bold",
      color: colors.text,
      textAlign: "center",
    },
    message: {
      fontSize: font(15),
      color: colors.textMuted,
      textAlign: "center",
      marginTop: 4,
    },
    button: {
      marginTop: 14,
    },
  });
}

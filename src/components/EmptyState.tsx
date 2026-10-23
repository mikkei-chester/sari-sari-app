import { StyleSheet, Text, View } from "react-native";

import Button, { IconName } from "@/components/Button";
import SpeechBubble from "@/components/SpeechBubble";
import Mascot, { MascotPose } from "@/components/Mascot";
import { Theme, useStyles } from "@/useTheme";

// What a list shows when it has nothing in it yet: Sarry the mascot (pose
// picked from `icon`), a short title, one line of help, and maybe a button.
//   <EmptyState icon="people-outline" title="No utang yet"
//               message="Customers who owe you show up here."
//               actionLabel="New customer" onAction={...} />
type EmptyStateProps = {
  icon: IconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  // Which Sarry to show. Without it, she's picked from the icon: a search →
  // thinking, all done (✓) → happy, anything else (an empty list) → sleeping.
  mascot?: MascotPose;
};

function poseFor(icon: IconName): MascotPose {
  if (icon === "search-outline") {
    return "searching";
  }
  if (icon === "alert-circle-outline" || icon === "person-outline") {
    return "thinking";
  }
  if (icon === "checkmark-circle-outline") {
    return "happy";
  }
  return "sleeping";
}

export default function EmptyState(props: EmptyStateProps) {
  const styles = useStyles(makeStyles);

  return (
    <View style={styles.box}>
      {/* Sarry the mascot (the icon still decides which pose) */}
      <Mascot pose={props.mascot ?? poseFor(props.icon)} size={110} talk style={styles.mascot} />
      {/* What she says, in her speech bubble */}
      <SpeechBubble tail="top" style={styles.bubble}>
        <Text style={styles.title}>{props.title}</Text>
        {props.message !== undefined ? <Text style={styles.message}>{props.message}</Text> : null}
      </SpeechBubble>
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
    mascot: {
      marginBottom: 14,
    },
    bubble: {
      maxWidth: 320,
      paddingHorizontal: 18,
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

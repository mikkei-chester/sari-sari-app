import { StyleSheet, Text, View } from "react-native";

import Button, { IconName } from "@/components/Button";
import { MIconName } from "@/components/Icon";
import SpeechBubble from "@/components/SpeechBubble";
import Mascot, { MascotPose } from "@/components/Mascot";
import { cardShadow, fonts, radius } from "@/theme";
import { Theme, useStyles } from "@/useTheme";

// What a list shows when it has nothing in it yet: ONE card with Sarry on the
// left, what she says in a bubble beside her (a short title + one line of
// help, like the Home greeting), and maybe a full-width button under it.
//   <EmptyState icon="people-outline" title="No utang yet"
//               message="Customers who owe you show up here."
//               actionLabel="New customer" actionColor="purple" onAction={...} />
// (2026-10-29: was a big centered Sarry + an outlined bubble + a floating
// green button, in the system font. Mikkei: "u need to work in this visual".)
type EmptyStateProps = {
  icon: IconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  // The button's color = the screen's job (purple on Utang). Default green.
  actionColor?: "green" | "blue" | "red" | "purple" | "orange" | "grey";
  actionIcon?: MIconName; // optional icon in the button
  // Optional: a second, outlined button under the first (a second way to start)
  secondLabel?: string;
  onSecond?: () => void;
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
    <View style={styles.card}>
      <View style={styles.row}>
        {/* Sarry (the icon still decides which pose, unless `mascot` is given) */}
        <Mascot pose={props.mascot ?? poseFor(props.icon)} size={72} talk />
        {/* What she says, in a bubble pointing at her */}
        <SpeechBubble tail="left" style={styles.bubble}>
          <Text style={styles.title}>{props.title}</Text>
          {props.message !== undefined ? <Text style={styles.message}>{props.message}</Text> : null}
        </SpeechBubble>
      </View>
      {props.actionLabel !== undefined && props.onAction !== undefined ? (
        <Button
          title={props.actionLabel}
          color={props.actionColor ?? "green"}
          mIcon={props.actionIcon}
          onPress={props.onAction}
          style={styles.button}
        />
      ) : null}
      {props.secondLabel !== undefined && props.onSecond !== undefined ? (
        <Button
          title={props.secondLabel}
          color={props.actionColor ?? "green"}
          outline
          onPress={props.onSecond}
          style={styles.button}
        />
      ) : null}
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    card: {
      gap: 12,
      padding: 14,
      marginTop: 4,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    // Sarry and the bubble line up at the top, so the tail points at her face
    row: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 2,
    },
    bubble: {
      flex: 1, // all the room next to Sarry: the words wrap, never get cut
      justifyContent: "center",
    },
    title: {
      fontSize: font(16),
      fontFamily: fonts.title,
      color: colors.text,
    },
    message: {
      fontSize: font(13),
      lineHeight: font(18),
      fontFamily: fonts.body,
      color: colors.textSoft,
      marginTop: 2,
    },
    button: {
      alignSelf: "stretch", // full width under the card's content
    },
  });
}

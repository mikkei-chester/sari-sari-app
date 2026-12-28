import { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { popIn } from "@/motion";
import i18n from "@/i18n";

import Mascot from "@/components/Mascot";
import { DialogButton, DialogRequest, onDialog } from "@/dialog";
import { keyTap } from "@/feedback";
import { fonts, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// Shows Sarry's popups (src/dialog.ts): a rounded card in the app's colors
// with Sarry, the title, the message and clear buttons. Dangerous buttons are
// red, the main one green, cancel grey. One at a time; the next waits.
export default function DialogHost() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  // The popups waiting to be shown; the first one is on screen
  const [queue, setQueue] = useState<DialogRequest[]>([]);

  useEffect(() => {
    return onDialog((request) => setQueue((current) => [...current, request]));
  }, []);

  const now = queue[0];

  function close(button: DialogButton | null) {
    setQueue((current) => current.slice(1));
    if (button !== null && button.onPress !== undefined) {
      // After the card is gone, so a new popup from onPress shows cleanly
      setTimeout(() => button.onPress?.(), 50);
    }
  }

  if (now === undefined) {
    return null;
  }

  const cancelButton = now.buttons.find((b) => b.style === "cancel") ?? null;
  // Worried Sarry = "are you sure?" (cancel or the red button). A list of choices
  // that also has a normal button is only a menu, so she stays happy there.
  const danger =
    now.buttons.some((b) => b.style === "destructive") &&
    now.buttons.every((b) => b.style === "destructive" || b.style === "cancel");
  // Two short buttons side by side; three (or long words) one under the other.
  // Over 12 letters ("Change payment") doesn't fit on one line in half a card.
  const stacked = now.buttons.length > 2 || now.buttons.some((b) => (b.text ?? "").length > 12);

  function backOrOutside() {
    if (now.cancelable || cancelButton !== null) {
      close(cancelButton);
    }
  }

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={backOrOutside}>
      {/* Fades in quickly; on closing it's gone at once */}
      <Animated.View entering={FadeIn.duration(100)} style={styles.flex1}>
      <Pressable style={styles.backdrop} onPress={backOrOutside} accessibilityLabel={i18n.t("common.close")}>
        {/* The card itself doesn't close when tapped */}
        <Pressable style={styles.cardWrap} onPress={() => {}}>
          <Animated.View entering={popIn} style={styles.card}>
            <Mascot pose={danger ? "worried" : "happy"} size={72} style={styles.mascot} />
            <Text style={styles.title}>{now.title}</Text>
            {now.message !== undefined && now.message !== "" ? <Text style={styles.message}>{now.message}</Text> : null}
            <View style={[styles.buttons, stacked ? styles.buttonsStacked : null]}>
              {now.buttons.map((button, index) => {
                const isCancel = button.style === "cancel";
                const isDanger = button.style === "destructive";
                return (
                  <Pressable
                    key={index}
                    onPress={() => {
                      keyTap();
                      close(button);
                    }}
                    style={({ pressed }) => [
                      styles.button,
                      stacked ? null : styles.flex1,
                      {
                        backgroundColor: isCancel ? "transparent" : isDanger ? colors.red : colors.green,
                        borderColor: isCancel ? colors.border : "transparent",
                      },
                      pressed ? styles.pressed : null,
                    ]}
                    accessibilityRole="button"
                  >
                    <Text style={[styles.buttonText, { color: isCancel ? colors.text : colors.white }]}>
                      {button.text ?? "OK"}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Animated.View>
        </Pressable>
      </Pressable>
      </Animated.View>
    </Modal>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    flex1: {
      flex: 1,
    },
    backdrop: {
      flex: 1,
      backgroundColor: "rgba(0, 0, 0, 0.5)",
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
    },
    cardWrap: {
      width: "100%",
      maxWidth: 380,
    },
    card: {
      alignItems: "center",
      paddingTop: 18,
      paddingBottom: 16,
      paddingHorizontal: 18,
      borderRadius: radius.large + 4,
      backgroundColor: colors.card,
    },
    mascot: {
      marginBottom: 6,
    },
    title: {
      fontSize: font(18),
      fontFamily: fonts.title,
      color: colors.text,
      textAlign: "center",
    },
    message: {
      fontSize: font(14),
      lineHeight: font(20),
      fontFamily: fonts.body,
      color: colors.textSoft,
      textAlign: "center",
      marginTop: 6,
    },
    buttons: {
      flexDirection: "row",
      gap: 8,
      marginTop: 16,
      alignSelf: "stretch",
    },
    buttonsStacked: {
      flexDirection: "column-reverse", // the main button on top, cancel at the bottom
    },
    button: {
      minHeight: 46,
      paddingHorizontal: 12,
      borderRadius: radius.medium,
      borderWidth: 1.5,
      alignItems: "center",
      justifyContent: "center",
    },
    pressed: {
      opacity: 0.75,
    },
    buttonText: {
      fontSize: font(15),
      fontFamily: fonts.label,
      textAlign: "center",
    },
  });
}

import { useSQLiteContext } from "expo-sqlite";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import Button from "@/components/Button";
import Mascot from "@/components/Mascot";
import PinPad from "@/components/PinPad";
import {
  askBiometrics,
  canUseBiometrics,
  checkPin,
  getBiometricsOn,
  hasPin,
  pinRecentlyOk,
  pinWaitSeconds,
  redeemRecoveryCode,
  rememberPinOk,
} from "@/lock";
import { fonts, minTap, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { sarryAlert } from "@/dialog";

// A CUSTOM HOOK: a function whose name starts with "use" and that uses other
// hooks (useState, useRef...) inside. Any screen can call it to get:
//   askPin(action) → runs `action` right away if no PIN is set, or if the
//                    PIN was entered in the last few minutes ("PIN once");
//                    otherwise asks for the fingerprint or PIN first.
//   askPin(action, { always: true }) → always asks (leaving Counter Mode)
//   pinModal       → the PIN popup; the screen must put {pinModal} in its JSX
//
// Example in a screen:
//   const { askPin, pinModal } = usePinGate();
//   <Pressable onPress={() => askPin(() => router.push("/edit/3"))}>
//   ...
//   {pinModal}
// The PIN itself is checked by src/lock.ts (saved as a hash in secure-store).
export function usePinGate() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  // Show the "Use fingerprint" button?
  const [fingerprint, setFingerprint] = useState(false);
  // "Forgot the PIN?": the recovery code box instead of the PIN box.
  // (Needed in Counter Mode, where there's no lock screen to recover from.)
  const [recovering, setRecovering] = useState(false);
  const [codeText, setCodeText] = useState("");

  // useRef keeps a value between renders WITHOUT re-drawing the screen when
  // it changes. Here: the action waiting for the right PIN.
  const pendingAction = useRef<(() => void) | null>(null);

  function runPending() {
    rememberPinOk(); // the next few minutes: no PIN again
    setVisible(false);
    const action = pendingAction.current;
    pendingAction.current = null;
    if (action !== null) {
      action();
    }
  }

  async function tryFingerprint() {
    const ok = await askBiometrics(t("lock.fingerprintPrompt"), t("lock.usePin"));
    if (ok) {
      runPending();
    }
  }

  // `options?` = an optional second argument; { always?: boolean } = an
  // object that may have `always` in it
  async function askPin(action: () => void, options?: { always?: boolean }) {
    try {
      if (!(await hasPin())) {
        action(); // no PIN set: nothing is locked
        return;
      }
      const always = options !== undefined && options.always === true;
      if (!always && pinRecentlyOk()) {
        action(); // the PIN was entered a moment ago
        return;
      }
      pendingAction.current = action;
      setCodeText("");
      setRecovering(false);
      const useFinger = (await getBiometricsOn(db)) && (await canUseBiometrics());
      setFingerprint(useFinger);
      setVisible(true);
      if (useFinger) {
        tryFingerprint(); // the popup is the fallback if they cancel
      }
    } catch (error) {
      sarryAlert(t("lock.couldntCheck"), String(error));
    }
  }


  // The right recovery code removes the PIN, then the action runs
  async function handleRecovery() {
    try {
      if (await redeemRecoveryCode(codeText)) {
        sarryAlert(t("lock.recoveryDone"), t("lock.recoveryDoneMessage"));
        runPending();
        return;
      }
      // Too many wrong tries in a row: say how long to wait instead of "wrong"
      const waitSeconds = await pinWaitSeconds();
      if (waitSeconds > 0) {
        sarryAlert(t("lock.recoveryWait", { seconds: waitSeconds }));
      } else {
        sarryAlert(t("lock.recoveryWrong"));
      }
    } catch (error) {
      sarryAlert(t("lock.couldntCheck"), String(error));
    }
  }

  function cancel() {
    pendingAction.current = null;
    setVisible(false);
  }

  const pinModal = (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={cancel}>
      {/* transparent = the screen behind stays visible; this dark box covers it.
          KeyboardAvoidingView: typing the recovery code, the keyboard used to
          cover the code box and its buttons; now the box moves up above it. */}
      <KeyboardAvoidingView behavior="padding" style={styles.backdrop}>
        <View style={styles.box}>
          <Mascot pose="head" size={64} style={styles.mascot} />
          <Text style={styles.title}>{t("lock.ownerPin")}</Text>
          {recovering ? (
            <>
              <Text style={styles.text}>{t("lock.recoveryHint")}</Text>
              <TextInput
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                placeholder={t("lock.recoveryPlaceholder")}
                autoCapitalize="characters"
                autoCorrect={false}
                value={codeText}
                onChangeText={setCodeText}
                accessibilityLabel={t("lock.recoveryTitle")}
              />
              <View style={styles.buttons}>
                <Button title={t("lock.back")} color="grey" outline style={styles.flex1} onPress={() => setRecovering(false)} />
                <Button title={t("lock.recoveryUse")} color="red" style={styles.flex1} onPress={handleRecovery} />
              </View>
            </>
          ) : (
            <>
              <Text style={styles.text}>{t("lock.needsPin")}</Text>
              {/* The number pad: the right PIN goes on by itself */}
              <PinPad
                check={checkPin}
                onSuccess={runPending}
                onFingerprint={fingerprint ? tryFingerprint : undefined}
                keySize={60}
              />
              <View style={styles.buttons}>
                <Button title={t("common.cancel")} color="grey" outline style={styles.flex1} onPress={cancel} />
              </View>
              <Pressable
                style={styles.link}
                onPress={() => setRecovering(true)}
                accessibilityRole="button"
                accessibilityLabel={t("lock.forgotPin")}
              >
                <Text style={styles.linkText}>{t("lock.forgotPin")}</Text>
              </Pressable>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );

  return { askPin, pinModal };
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    mascot: {
      alignSelf: "center",
      marginBottom: 4,
    },
    backdrop: {
      flex: 1,
      backgroundColor: "rgba(0, 0, 0, 0.5)", // half-see-through black
      justifyContent: "center",
      padding: 24,
    },
    box: {
      backgroundColor: colors.card,
      borderRadius: radius.large,
      padding: 20,
      width: "100%",
      maxWidth: 380, // like Sarry's popups, on a tablet
      alignSelf: "center",
    },
    title: {
      fontSize: font(20),
      fontFamily: fonts.title,
      color: colors.text,
    },
    text: {
      fontSize: font(15),
      color: colors.textSoft,
      marginTop: 4,
      marginBottom: 12,
    },
    input: {
      color: colors.text,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: radius.medium,
      paddingHorizontal: 10,
      paddingVertical: 10,
      fontSize: font(22),
      letterSpacing: 8,
      textAlign: "center",
    },
    buttons: {
      flexDirection: "row",
      gap: 8,
      marginTop: 16,
    },
    flex1: {
      flex: 1,
    },
    link: {
      minHeight: minTap,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 4,
    },
    linkText: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.blue,
    },
  });
}

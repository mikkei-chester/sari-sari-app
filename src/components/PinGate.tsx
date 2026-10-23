import { useSQLiteContext } from "expo-sqlite";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import Button from "@/components/Button";
import Mascot from "@/components/Mascot";
import {
  askBiometrics,
  canUseBiometrics,
  checkPin,
  getBiometricsOn,
  hasPin,
  pinRecentlyOk,
  redeemRecoveryCode,
  rememberPinOk,
} from "@/lock";
import { minTap, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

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
  const [pinText, setPinText] = useState("");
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
      setPinText("");
      setCodeText("");
      setRecovering(false);
      const useFinger = (await getBiometricsOn(db)) && (await canUseBiometrics());
      setFingerprint(useFinger);
      setVisible(true);
      if (useFinger) {
        tryFingerprint(); // the popup is the fallback if they cancel
      }
    } catch (error) {
      Alert.alert(t("lock.couldntCheck"), String(error));
    }
  }

  async function handleOk() {
    try {
      if (!(await checkPin(pinText))) {
        Alert.alert(t("lock.wrongPin"), t("lock.wrongPinMessage"));
        setPinText("");
        return;
      }
      runPending();
    } catch (error) {
      Alert.alert(t("lock.couldntCheck"), String(error));
    }
  }

  // The right recovery code removes the PIN, then the action runs
  async function handleRecovery() {
    try {
      if (await redeemRecoveryCode(codeText)) {
        Alert.alert(t("lock.recoveryDone"), t("lock.recoveryDoneMessage"));
        runPending();
        return;
      }
      Alert.alert(t("lock.recoveryWrong"));
    } catch (error) {
      Alert.alert(t("lock.couldntCheck"), String(error));
    }
  }

  function cancel() {
    pendingAction.current = null;
    setVisible(false);
  }

  const pinModal = (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={cancel}>
      {/* transparent = the screen behind stays visible; this dark box covers it */}
      <View style={styles.backdrop}>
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
              <TextInput
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                keyboardType="number-pad"
                secureTextEntry // shows dots instead of the numbers
                autoFocus={!fingerprint}
                value={pinText}
                onChangeText={setPinText}
                onSubmitEditing={handleOk}
                accessibilityLabel={t("lock.pinPlaceholder")}
              />
              {fingerprint ? (
                <Button
                  title={t("lock.useFingerprint")}
                  icon="finger-print"
                  color="green"
                  outline
                  style={styles.fingerButton}
                  onPress={tryFingerprint}
                />
              ) : null}
              <View style={styles.buttons}>
                <Button title={t("common.cancel")} color="grey" outline style={styles.flex1} onPress={cancel} />
                <Button title={t("lock.ok")} icon="lock-open-outline" color="blue" style={styles.flex1} onPress={handleOk} />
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
      </View>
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
    },
    title: {
      fontSize: font(20),
      fontWeight: "bold",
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
    fingerButton: {
      marginTop: 12,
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
      fontWeight: "bold",
      color: colors.blue,
    },
  });
}

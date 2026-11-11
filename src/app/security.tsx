import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";

import { useAppLock } from "@/components/AppLock";
import Button from "@/components/Button";
import Card from "@/components/Card";
import Header from "@/components/Header";
import PinPad from "@/components/PinPad";
import SarryIcon from "@/components/SarryIcon";
import { usePinGate } from "@/components/PinGate";
import Sheet from "@/components/Sheet";
import {
  canUseBiometrics,
  checkPin,
  getBiometricsOn,
  getHideInRecents,
  getRelockMinutes,
  PIN_GRACE_MINUTES,
  hasPin,
  hasRecoveryCode,
  isLockEnabled,
  makeRecoveryCode,
  RELOCK_CHOICES,
  removePin,
  setBiometricsOn,
  setHideInRecents,
  setLockEnabled,
  setPin,
  setRelockMinutes,
} from "@/lock";
import { fonts, minTap, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { sarryAlert } from "@/dialog";

// This file is the route "/security" (More → Lock & PIN, Settings → Lock & PIN):
// the owner PIN, the recovery code, the app lock and Counter Mode.
// Everything here that makes things LESS safe asks for the PIN first.
export default function SecurityScreen() {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const { askPin, pinModal } = usePinGate();
  const { startCounterMode, refreshRecentsCover } = useAppLock();

  // What's saved now
  const [pinIsSet, setPinIsSet] = useState(false);
  const [recoveryIsSet, setRecoveryIsSet] = useState(false);
  const [lockOn, setLockOn] = useState(false);
  const [fingerprintAvailable, setFingerprintAvailable] = useState(false);
  const [fingerprintOn, setFingerprintOn] = useState(true);
  const [relockMinutes, setRelockMinutesState] = useState(5);
  const [hideInRecents, setHideInRecentsState] = useState(false);

  // The "set / change PIN" sheet
  const [pinSheet, setPinSheet] = useState<"set" | "change" | null>(null);
  // The "More" sheet with the rare PIN actions (Remove PIN, new recovery code)
  const [moreSheet, setMoreSheet] = useState(false);
  // The pad's step, the first new PIN (to compare), and a shake counter
  const [pinStep, setPinStep] = useState<"current" | "new" | "again">("new");
  const [firstPin, setFirstPin] = useState("");
  const [shake, setShake] = useState(0);
  // A new recovery code to show ONCE (null = popup closed)
  const [shownCode, setShownCode] = useState<string | null>(null);

  async function load() {
    try {
      setPinIsSet(await hasPin());
      setRecoveryIsSet(await hasRecoveryCode());
      setLockOn(await isLockEnabled());
      setFingerprintAvailable(await canUseBiometrics());
      setFingerprintOn(await getBiometricsOn(db));
      setRelockMinutesState(await getRelockMinutes(db));
      setHideInRecentsState(await getHideInRecents(db));
    } catch (error) {
      console.log("Couldn't load the lock settings:", error);
    }
  }

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  // ─── PIN ────────────────────────────────────────────────────────────

  function openPinSheet(kind: "set" | "change") {
    // Changing starts with the current PIN; setting starts with the new one
    setPinStep(kind === "change" ? "current" : "new");
    setFirstPin("");
    setShake(0);
    setPinSheet(kind);
  }

  // Setting / changing the PIN on the number pad, one step at a time:
  //   (change only) the current PIN → the new PIN → the new PIN again
  async function handlePinStep(pin: string) {
    try {
      if (pinStep === "current") {
        if (await checkPin(pin)) {
          setPinStep("new");
        } else {
          setShake(shake + 1);
        }
        return;
      }
      if (pinStep === "new") {
        setFirstPin(pin);
        setPinStep("again");
        return;
      }
      // "again": must be the same as the first one
      if (pin !== firstPin) {
        setShake(shake + 1);
        setPinStep("new"); // start the new PIN over
        sarryAlert(t("security.pinsDontMatch"));
        return;
      }
      const code = await setPin(pin); // a new PIN comes with a new recovery code
      setPinSheet(null);
      await load();
      setShownCode(code);
    } catch (error) {
      sarryAlert(t("security.couldntSave"), String(error));
    }
  }

  function confirmRemovePin() {
    sarryAlert(t("security.removeTitle"), t("security.removeMessage"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("security.removePin"),
        style: "destructive",
        onPress: async () => {
          try {
            await removePin();
            await load();
          } catch (error) {
            sarryAlert(t("security.couldntSave"), String(error));
          }
        },
      },
    ]);
  }

  async function handleNewRecovery() {
    try {
      const code = await makeRecoveryCode();
      await load();
      setShownCode(code);
    } catch (error) {
      sarryAlert(t("security.couldntSave"), String(error));
    }
  }

  // ─── App lock ───────────────────────────────────────────────────────

  async function saveLock(on: boolean) {
    try {
      await setLockEnabled(on);
      setLockOn(on);
      await refreshRecentsCover(); // the recents cover only applies while the lock is on
    } catch (error) {
      sarryAlert(t("security.couldntSave"), String(error));
    }
  }

  function toggleLock(on: boolean) {
    if (on) {
      if (!pinIsSet) {
        sarryAlert(t("security.needPinFirst"), t("security.needPinFirstMessage"));
        return;
      }
      saveLock(true);
    } else {
      askPin(() => saveLock(false)); // turning it OFF needs the PIN
    }
  }

  async function toggleFingerprint(on: boolean) {
    try {
      await setBiometricsOn(db, on);
      setFingerprintOn(on);
    } catch (error) {
      sarryAlert(t("security.couldntSave"), String(error));
    }
  }

  async function toggleHideInRecents(on: boolean) {
    try {
      await setHideInRecents(db, on);
      setHideInRecentsState(on);
      await refreshRecentsCover();
    } catch (error) {
      sarryAlert(t("security.couldntSave"), String(error));
    }
  }

  async function chooseRelock(minutes: number) {
    try {
      await setRelockMinutes(db, minutes);
      setRelockMinutesState(minutes);
    } catch (error) {
      sarryAlert(t("security.couldntSave"), String(error));
    }
  }

  // ─── Counter Mode ───────────────────────────────────────────────────

  function handleStartCounter() {
    if (!pinIsSet) {
      sarryAlert(t("security.needPinFirst"), t("security.needPinFirstMessage"));
      return;
    }
    // The PIN every time, even if it was just set (see useAskStartCounter)
    askPin(
      () => {
        startCounterMode().catch((error) => sarryAlert(t("security.couldntSave"), String(error)));
      },
      { always: true }
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
      {/* Owner PIN */}
      <Header title={t("security.pinGroup")} />
      <Card>
        <Text style={[styles.status, { color: pinIsSet ? colors.green : colors.textSoft }]}>
          {pinIsSet ? `✓ ${t("security.pinSet")}` : t("security.pinNotSet")}
        </Text>
        <Text style={styles.hint}>{t("security.pinHint")}</Text>
        {pinIsSet ? <Text style={styles.small}>{t("security.pinOnce", { minutes: PIN_GRACE_MINUTES })}</Text> : null}
        {pinIsSet ? (
          <>
            {!recoveryIsSet ? <Text style={styles.warning}>{t("security.noRecovery")}</Text> : null}
            {/* The everyday action is big; the rare, risky ones wait behind "More" */}
            <View style={styles.pinActions}>
              <Button
                title={t("security.changePin")}
                cartoon="pin-lock"
                color="blue"
                outline
                style={styles.flex1}
                onPress={() => openPinSheet("change")}
              />
              <Button
                title={t("security.more")}
                mIcon="more-horiz"
                color="grey"
                outline
                onPress={() => setMoreSheet(true)}
              />
            </View>
          </>
        ) : (
          <Button
            title={t("security.setPin")}
            cartoon="pin-lock"
            color="green"
            size="big"
            style={styles.gapTop}
            onPress={() => openPinSheet("set")}
          />
        )}
      </Card>

      {/* App lock */}
      <Header title={t("security.lockGroup")} />
      <Card>
        <View style={styles.switchRow}>
          <View style={styles.flex1}>
            <Text style={styles.switchTitle}>{t("security.lockApp")}</Text>
            <Text style={styles.small}>{t("security.lockAppHint")}</Text>
          </View>
          <Switch
            value={lockOn}
            onValueChange={toggleLock}
            trackColor={{ false: colors.border, true: colors.green }}
            thumbColor={colors.white}
            accessibilityLabel={t("security.lockApp")}
          />
        </View>

        {lockOn ? (
          <>
            {fingerprintAvailable ? (
              <View style={styles.switchRow}>
                <View style={styles.flex1}>
                  <Text style={styles.switchTitle}>{t("security.fingerprint")}</Text>
                  <Text style={styles.small}>{t("security.fingerprintHint")}</Text>
                </View>
                <Switch
                  value={fingerprintOn}
                  onValueChange={toggleFingerprint}
                  trackColor={{ false: colors.border, true: colors.green }}
                  thumbColor={colors.white}
                  accessibilityLabel={t("security.fingerprint")}
                />
              </View>
            ) : (
              <Text style={styles.small}>{t("security.noFingerprint")}</Text>
            )}

            <View style={styles.switchRow}>
              <View style={styles.flex1}>
                <Text style={styles.switchTitle}>{t("security.hideRecents")}</Text>
                <Text style={styles.small}>{t("security.hideRecentsHint")}</Text>
              </View>
              <Switch
                value={hideInRecents}
                onValueChange={toggleHideInRecents}
                trackColor={{ false: colors.border, true: colors.green }}
                thumbColor={colors.white}
                accessibilityLabel={t("security.hideRecents")}
              />
            </View>

            <Text style={styles.relockTitle}>{t("security.relockAfter")}</Text>
            <View style={styles.chipRow}>
              {RELOCK_CHOICES.map((minutes) => {
                const chosen = relockMinutes === minutes;
                return (
                  <Pressable
                    key={minutes}
                    style={[styles.chip, chosen ? styles.chipOn : null]}
                    onPress={() => chooseRelock(minutes)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: chosen }}
                  >
                    <Text style={[styles.chipText, chosen ? styles.chipTextOn : null]}>
                      {minutes === 0 ? t("security.relockNow") : t("security.relockMinutes", { count: minutes })}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}
      </Card>

      {/* Counter Mode */}
      <Header title={t("security.counterGroup")} />
      <Card>
        <View style={styles.counterTop}>
          <SarryIcon name="counter" size={44} />
          <Text style={[styles.small, styles.flex1]}>{t("security.counterHint")}</Text>
        </View>
        <Button
          title={t("security.startCounter")}
          cartoon="counter"
          color="green"
          outline
          style={styles.gapTop}
          onPress={handleStartCounter}
        />
      </Card>

      {/* The rare PIN actions. The sheet closes first, then the PIN is asked. */}
      <Sheet visible={moreSheet} title={t("security.moreTitle")} onClose={() => setMoreSheet(false)}>
        <Button
          title={t("security.newRecovery")}
          mIcon="key"
          color="grey"
          outline
          onPress={() => {
            setMoreSheet(false);
            askPin(handleNewRecovery);
          }}
        />
        <Text style={styles.small}>{t("security.newRecoveryHint")}</Text>
        <Button
          title={t("security.removePin")}
          mIcon="delete"
          color="red"
          outline
          style={styles.gapTop}
          onPress={() => {
            setMoreSheet(false);
            askPin(confirmRemovePin);
          }}
        />
      </Sheet>

      {/* Set / change PIN */}
      <Sheet
        visible={pinSheet !== null}
        title={pinSheet === "change" ? t("security.changePin") : t("security.setPin")}
        onClose={() => setPinSheet(null)}
      >
        <Text style={styles.pinStepText}>
          {pinStep === "current"
            ? t("security.currentPin")
            : pinStep === "new"
              ? t("security.newPinPad")
              : t("security.newPinAgain")}
        </Text>
        {/* key = the step: a fresh, empty pad for each step */}
        <PinPad key={pinStep} onSubmit={handlePinStep} shake={shake} keySize={58} />
      </Sheet>

      {/* The new recovery code, shown ONCE. No tapping outside to close:
          only "I wrote it down", so it isn't lost by accident. */}
      <Modal visible={shownCode !== null} transparent animationType="fade" onRequestClose={() => {}}>
        <View style={styles.backdrop}>
          <View style={styles.codeBox}>
            <Text style={styles.codeTitle}>{t("security.recoveryShowTitle")}</Text>
            <Text style={styles.code} selectable>
              {shownCode}
            </Text>
            <Text style={styles.hint}>{t("security.recoveryShowMessage", { code: shownCode ?? "" })}</Text>
            <Button
              title={t("security.recoveryWroteIt")}
              color="green"
              size="big"
              onPress={() => setShownCode(null)}
            />
          </View>
        </View>
      </Modal>

      {pinModal}
    </ScrollView>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    pinStepText: {
      fontSize: font(16),
      fontFamily: fonts.label,
      color: colors.text,
      textAlign: "center",
      marginBottom: 12,
    },
    screen: {
      padding: 16,
      paddingBottom: 40,
    },
    flex1: {
      flex: 1,
    },
    gapTop: {
      marginTop: 10,
    },
    pinActions: {
      flexDirection: "row",
      gap: 8,
      marginTop: 12,
    },
    counterTop: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    gapBottom: {
      marginBottom: 10,
    },
    status: {
      fontSize: font(18),
      fontFamily: fonts.label,
    },
    hint: {
      fontSize: font(14),
      color: colors.textSoft,
      marginTop: 4,
    },
    small: {
      fontSize: font(13),
      color: colors.textMuted,
      marginTop: 4,
    },
    warning: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.orange,
      marginTop: 12,
      marginBottom: 4,
    },
    switchRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      minHeight: 56,
      paddingVertical: 6,
    },
    switchTitle: {
      fontSize: font(16),
      fontFamily: fonts.label,
      color: colors.text,
    },
    relockTitle: {
      fontSize: font(14),
      color: colors.textSoft,
      marginTop: 12,
      marginBottom: 8,
    },
    chipRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    chip: {
      minHeight: minTap,
      minWidth: 64,
      paddingHorizontal: 14,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: radius.medium,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    chipOn: {
      backgroundColor: colors.green,
      borderColor: colors.green,
    },
    chipText: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    chipTextOn: {
      color: colors.white,
    },
    backdrop: {
      flex: 1,
      justifyContent: "center",
      padding: 24,
      backgroundColor: "rgba(0, 0, 0, 0.55)",
    },
    codeBox: {
      padding: 20,
      borderRadius: radius.large,
      backgroundColor: colors.card,
    },
    codeTitle: {
      fontSize: font(20),
      fontFamily: fonts.title,
      color: colors.text,
    },
    code: {
      fontSize: font(34),
      fontFamily: fonts.title,
      letterSpacing: 4,
      color: colors.green,
      textAlign: "center",
      marginVertical: 16,
    },
  });
}

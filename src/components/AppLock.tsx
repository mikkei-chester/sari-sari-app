import { useSQLiteContext } from "expo-sqlite";
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppState, KeyboardAvoidingView, Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { requireOptionalNativeModule } from "expo";

import Button from "@/components/Button";
import PinPad from "@/components/PinPad";
import Mascot from "@/components/Mascot";
import Logo from "@/components/Logo";
import { hasPin,
  askBiometrics,
  canUseBiometrics,
  checkPin,
  getBiometricsOn,
  getCounterMode,
  forgetPinOk,
  getHideInRecents,
  getRelockMinutes,
  isAskingBiometrics,
  isLockEnabled,
  moveOldPin,
  pinWaitSeconds,
  redeemRecoveryCode,
  setCounterMode,
  rememberPinOk,
} from "@/lock";
import { fonts, minTap, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { sarryAlert } from "@/dialog";

// What any screen can read with useAppLock()
type AppLockValue = {
  counterMode: boolean;
  locked: boolean; // the lock screen is showing (e.g. the tour waits for this)
  startCounterMode: () => Promise<void>;
  exitCounterMode: () => Promise<void>;
  // Call after the lock or the "hide in recent apps" setting changes
  refreshRecentsCover: () => Promise<void>;
};

const AppLockContext = createContext<AppLockValue | null>(null);

// Wraps the whole app (in _layout.tsx). It:
// 1. moves an old plain-text PIN into secure-store (once),
// 2. shows the lock screen when the app opens, and again when it comes back
//    after being in the background longer than the relock time,
// 3. remembers Counter Mode (the app shows only the counter while it's on).
// Counter Mode is never locked: a helper at the counter has no PIN.
export function AppLockProvider(props: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [ready, setReady] = useState(false); // false until the lock check is done
  const [locked, setLocked] = useState(false);
  const [counterMode, setCounterModeState] = useState(false);

  // When the app went to the background (null = it's in front)
  const backgroundAt = useRef<number | null>(null);
  // The AppState listener below is made once, so it reads Counter Mode from a ref
  const counterModeRef = useRef(false);

  // Hides the app in the phone's recent-apps list (and blocks screenshots)
  // only when ALL of these are true: the lock is on, the "hide in recent
  // apps" setting is on, and Counter Mode is off. Otherwise it lets
  // screenshots work as normal. Safe to call any time.
  const refreshRecentsCover = useCallback(async () => {
    try {
      const wanted = !counterModeRef.current && (await isLockEnabled()) && (await getHideInRecents(db));
      // The native part of expo-screen-capture is only in builds made after
      // 2026-11-09 (not in the current Sarry Dev or Expo Go). First ask quietly
      // whether it's there: requireOptionalNativeModule gives null instead of
      // a red error. Without it there is nothing to hide, so stop here.
      if (requireOptionalNativeModule("ExpoScreenCapture") === null) {
        return;
      }
      // Loaded here (not at the top of the file) on purpose: a top-level
      // import would crash the whole app in a build without the native part.
      const ScreenCapture = require("expo-screen-capture");
      if (wanted) {
        await ScreenCapture.preventScreenCaptureAsync();
      } else {
        await ScreenCapture.allowScreenCaptureAsync();
      }
    } catch (error) {
      console.log("Couldn't change the recents cover:", error);
    }
  }, [db]);

  // At start: move the old PIN, read Counter Mode, lock if the lock is on
  useEffect(() => {
    async function start() {
      try {
        await moveOldPin(db);
        const counter = await getCounterMode(db);
        counterModeRef.current = counter;
        setCounterModeState(counter);
        if (!counter && (await isLockEnabled())) {
          setLocked(true);
        }
        await refreshRecentsCover();
      } catch (error) {
        console.log("Couldn't check the lock:", error);
      }
      setReady(true);
    }
    start();
  }, []);

  // AppState tells us when the app goes to the background and comes back
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "background") {
        if (!isAskingBiometrics()) {
          backgroundAt.current = Date.now();
        }
        return;
      }
      if (state !== "active") {
        return;
      }
      const since = backgroundAt.current;
      backgroundAt.current = null;
      // Away for a minute or more → protected actions ask for the PIN again
      // (a quick trip to the camera or the share menu doesn't count)
      if (since !== null && Date.now() - since >= 60 * 1000) {
        forgetPinOk();
      }
      if (since === null || counterModeRef.current) {
        return;
      }
      checkRelock(since);
    });
    // Cleanup: stop listening if this ever goes away
    return () => subscription.remove();
  }, []);

  async function checkRelock(since: number) {
    try {
      if (!(await isLockEnabled())) {
        return;
      }
      const minutes = await getRelockMinutes(db);
      if (Date.now() - since >= minutes * 60 * 1000) {
        setLocked(true);
      }
    } catch (error) {
      console.log("Couldn't check the lock:", error);
    }
  }

  // useCallback keeps the same function between renders, so the useMemo below
  // only makes a new value when counterMode or locked really change
  const startCounterMode = useCallback(async () => {
    forgetPinOk(); // a helper takes the phone: ask for the PIN again
    await setCounterMode(db, true);
    counterModeRef.current = true;
    setCounterModeState(true);
    await refreshRecentsCover(); // Counter Mode is never hidden
  }, [db, refreshRecentsCover]);

  const exitCounterMode = useCallback(async () => {
    await setCounterMode(db, false);
    counterModeRef.current = false;
    setCounterModeState(false);
    await refreshRecentsCover();
  }, [db, refreshRecentsCover]);

  const contextValue = useMemo(
    () => ({ counterMode, locked, startCounterMode, exitCounterMode, refreshRecentsCover }),
    [counterMode, locked, startCounterMode, exitCounterMode, refreshRecentsCover]
  );

  if (!ready) {
    return null; // a split second at start, so nothing shows before the lock
  }

  return (
    <AppLockContext.Provider value={contextValue}>
      {props.children}
      {/* Unlocking the app with the PIN counts for "PIN once" too */}
      <LockScreen
        visible={locked}
        onUnlock={() => {
          rememberPinOk();
          setLocked(false);
        }}
      />
    </AppLockContext.Provider>
  );
}

export function useAppLock(): AppLockValue {
  const value = useContext(AppLockContext);
  if (value === null) {
    throw new Error("useAppLock() must be used inside <AppLockProvider>.");
  }
  return value;
}

// ─── The lock screen ──────────────────────────────────────────────────

function LockScreen(props: { visible: boolean; onUnlock: () => void }) {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const [fingerprint, setFingerprint] = useState(false);
  // "Forgot the PIN?" shows the recovery code box instead
  const [recovering, setRecovering] = useState(false);
  const [codeText, setCodeText] = useState("");

  // Each time the lock screen shows: start fresh, and offer the fingerprint
  useEffect(() => {
    if (!props.visible) {
      return;
    }
    setCodeText("");
    setRecovering(false);
    async function offerFingerprint() {
      const useFinger = (await getBiometricsOn(db)) && (await canUseBiometrics());
      setFingerprint(useFinger);
      if (useFinger) {
        tryFingerprint();
      }
    }
    offerFingerprint();
  }, [props.visible]);

  async function tryFingerprint() {
    if (await askBiometrics(t("lock.fingerprintPrompt"), t("lock.usePin"))) {
      props.onUnlock();
    }
  }


  async function handleRecovery() {
    try {
      if (await redeemRecoveryCode(codeText)) {
        props.onUnlock();
        sarryAlert(t("lock.recoveryDone"), t("lock.recoveryDoneMessage"));
        return;
      }
      // Wrong (or refused because of a wait): show the wait if there is one
      const left = await pinWaitSeconds();
      sarryAlert(left > 0 ? t("lock.recoveryWait", { seconds: left }) : t("lock.recoveryWrong"));
    } catch (error) {
      sarryAlert(t("lock.couldntCheck"), String(error));
    }
  }

  return (
    // onRequestClose does nothing: Android's back button can't skip the lock
    <Modal visible={props.visible} animationType="fade" onRequestClose={() => {}} statusBarTranslucent>
      {/* KeyboardAvoidingView: the recovery code box and its buttons move up
          above the keyboard instead of hiding behind it */}
      <KeyboardAvoidingView behavior="padding" style={styles.screen}>
        <Mascot pose="locking" size={84} />
        <Logo size={34} />
        <Text style={styles.title}>{t("lock.locked")}</Text>

        {recovering ? (
          <>
            <Text style={styles.hint}>{t("lock.recoveryHint")}</Text>
            <TextInput
              style={styles.input}
              placeholder={t("lock.recoveryPlaceholder")}
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
              autoCorrect={false}
              value={codeText}
              onChangeText={setCodeText}
              accessibilityLabel={t("lock.recoveryTitle")}
            />
            <Button title={t("lock.recoveryUse")} color="red" size="big" style={styles.wide} onPress={handleRecovery} />
            <Button title={t("lock.back")} color="grey" outline style={styles.wide} onPress={() => setRecovering(false)} />
          </>
        ) : (
          <>
            <Text style={styles.hint}>{t("lock.enterPin")}</Text>
            {/* The number pad: the right PIN unlocks by itself */}
            <PinPad
              check={checkPin}
              onSuccess={props.onUnlock}
              onFingerprint={fingerprint ? tryFingerprint : undefined}
              keySize={68}
            />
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
      </KeyboardAvoidingView>
    </Modal>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
      backgroundColor: colors.background,
    },
    title: {
      fontSize: font(22),
      fontFamily: fonts.title,
      color: colors.text,
      marginTop: 18,
    },
    hint: {
      fontSize: font(15),
      color: colors.textSoft,
      textAlign: "center",
      marginTop: 6,
      marginBottom: 18,
    },
    input: {
      alignSelf: "stretch",
      minHeight: minTap + 8,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      color: colors.text,
      fontSize: font(22),
      letterSpacing: 6,
      textAlign: "center",
      marginTop: 12,
    },
    wide: {
      alignSelf: "stretch",
      marginTop: 12,
    },
    link: {
      minHeight: minTap,
      justifyContent: "center",
      marginTop: 8,
    },
    linkText: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.blue,
    },
  });
}

// The Counter Mode tile (Home, More) and its button in Lock & PIN. Starting it
// always asks for the owner's PIN (or fingerprint), even right after setting
// the PIN, the same as leaving it: only the owner changes what the phone can
// do. No PIN yet: nobody could get out again, so it offers to set one.
// The screen passes its own askPin (usePinGate) and shows its {pinModal}.
export function useAskStartCounter(
  askPin: (action: () => void, options?: { always?: boolean }) => void | Promise<void>
): () => void {
  const { startCounterMode } = useAppLock();
  const { t } = useTranslation();

  return async function askStartCounter() {
    if (!(await hasPin())) {
      sarryAlert(t("security.needPinFirst"), t("security.needPinFirstMessage"), [
        { text: t("common.cancel"), style: "cancel" },
        { text: t("more.setPin"), onPress: () => router.push("/security") },
      ]);
      return;
    }
    askPin(
      () => {
        startCounterMode().catch((error) => sarryAlert(t("security.couldntSave"), String(error)));
      },
      { always: true }
    );
  };
}

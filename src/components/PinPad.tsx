import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";

import Icon from "@/components/Icon";
import { keyTap, scanError } from "@/feedback";
import { notePinRight, notePinWrong, pinWaitSeconds } from "@/lock";
import { fonts } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// A number pad for the owner PIN, like GCash / bank apps: dots on top, big
// round 1–9 / 0 buttons, ⌫, and 👆 for the fingerprint. No keyboard.
//   <PinPad check={(pin) => checkPin(pin)} onSuccess={unlock} onFingerprint={tryFinger} />
//
// PINs are 4 to 8 digits, so there's no "OK" button: from the 4th digit on,
// every new digit is checked, and the right PIN unlocks at once. A wrong one
// (8 digits, or a short pause after typing) shakes the dots and clears.

const MIN_LENGTH = 4;
const MAX_LENGTH = 8;
const WRONG_AFTER_MS = 1300; // a pause this long after a wrong PIN = "wrong"

// Two ways to use it:
//   CHECK an existing PIN: check + onSuccess (unlocks by itself, see above)
//   CREATE a new PIN: onSubmit → a ✓ key (bottom left) sends the typed PIN
//   (4–8 digits) to the screen, which decides what's next.
type PinPadProps = {
  check?: (pin: string) => Promise<boolean>;
  onSuccess?: () => void;
  onSubmit?: (pin: string) => void;
  onFingerprint?: () => void; // shows the 👆 key when given (check mode)
  shake?: number; // change this number to shake the dots (e.g. "the PINs don't match")
  keySize?: number; // default 64
};

export default function PinPad(props: PinPadProps) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const [pin, setPin] = useState("");
  const [wrong, setWrong] = useState(false);
  const keySize = props.keySize ?? 64;
  // The "wrong after a pause" timer
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Too many wrong PINs: seconds left before the pad works again (0 = now)
  const [waitLeft, setWaitLeft] = useState(0);

  // Check mode: is there a wait (also after the app was closed)? While
  // there is, count it down once a second. setInterval runs a function
  // again and again until clearInterval stops it.
  useEffect(() => {
    if (props.check === undefined) {
      return;
    }
    let stopped = false;
    async function refresh() {
      const left = await pinWaitSeconds();
      if (!stopped) {
        setWaitLeft(left);
      }
    }
    refresh().catch(() => {});
    const ticker = setInterval(() => {
      refresh().catch(() => {});
    }, 1000);
    return () => {
      stopped = true;
      clearInterval(ticker);
    };
  }, []);

  // A whole PIN was wrong: count it (the wait may start), then shake
  function wrongAttempt() {
    showWrong();
    notePinWrong()
      .then(() => pinWaitSeconds())
      .then(setWaitLeft)
      .catch((error) => console.log("Couldn't count the wrong PIN:", error));
  }
  // The dots' sideways shake
  const shakeX = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shakeX.value }] }));

  // Stop the timer if the pad goes away
  useEffect(() => {
    return () => {
      if (timer.current !== null) {
        clearTimeout(timer.current);
      }
    };
  }, []);

  function showWrong() {
    scanError(); // the error buzz
    setWrong(true);
    setPin("");
    shakeX.value = withSequence(
      withTiming(-10, { duration: 50 }),
      withTiming(10, { duration: 50 }),
      withTiming(-6, { duration: 50 }),
      withTiming(0, { duration: 50 })
    );
  }

  // The screen asks for a shake (create mode: "they don't match")
  useEffect(() => {
    if (props.shake !== undefined && props.shake > 0) {
      showWrong();
    }
  }, [props.shake]);

  // ✓ in create mode
  function submit() {
    if (pin.length < MIN_LENGTH || props.onSubmit === undefined) {
      return;
    }
    keyTap();
    const typed = pin;
    setPin("");
    props.onSubmit(typed);
  }

  async function addDigit(digit: string) {
    // Too many wrong PINs: the digits do nothing until the wait is over
    if (pin.length >= MAX_LENGTH || (props.check !== undefined && waitLeft > 0)) {
      return;
    }
    keyTap();
    setWrong(false);
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    const next = pin + digit;
    setPin(next);
    if (props.check === undefined || props.onSuccess === undefined) {
      return; // create mode: nothing to check, the ✓ key sends it
    }
    if (next.length < MIN_LENGTH) {
      return;
    }
    try {
      if (await props.check(next)) {
        setPin("");
        notePinRight().catch(() => {});
        props.onSuccess();
        return;
      }
    } catch (error) {
      console.log("Couldn't check the PIN:", error);
    }
    if (next.length >= MAX_LENGTH) {
      wrongAttempt();
    } else {
      // Maybe they're still typing a longer PIN: wait a moment first
      timer.current = setTimeout(wrongAttempt, WRONG_AFTER_MS);
    }
  }

  function removeDigit() {
    keyTap();
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    setPin(pin.slice(0, -1)); // all but the last digit
  }

  // At least 4 dots; more appear as a longer PIN is typed
  const dotCount = Math.max(MIN_LENGTH, pin.length);
  const dots = [];
  for (let i = 0; i < dotCount; i++) {
    dots.push(<View key={i} style={[styles.dot, i < pin.length ? styles.dotOn : null, wrong ? styles.dotWrong : null]} />);
  }

  // One round key. A helper that RETURNS the key's JSX (not a component
  // declared in here: React would see a "new" component on every redraw).
  function renderKey(keyProps: { label?: string; icon?: "backspace" | "fingerprint" | "check"; onPress?: () => void; a11y: string }) {
    if (keyProps.onPress === undefined) {
      return <View style={{ width: keySize, height: keySize }} />; // an empty spot
    }
    return (
      <Pressable
        onPress={keyProps.onPress}
        // A round green ripple from the finger, as big as the key
        android_ripple={{ color: "rgba(27, 127, 75, 0.22)", borderless: true, radius: keySize / 2 }}
        style={({ pressed }) => [
          styles.key,
          { width: keySize, height: keySize, borderRadius: keySize / 2 },
          pressed ? styles.keyPressed : null,
        ]}
        accessibilityRole="button"
        accessibilityLabel={keyProps.a11y}
      >
        {keyProps.icon !== undefined ? (
          <Icon name={keyProps.icon} size={font(26)} color={keyProps.icon === "backspace" ? colors.text : colors.green} />
        ) : (
          <Text style={styles.keyText}>{keyProps.label}</Text>
        )}
      </Pressable>
    );
  }

  const rows = [
    ["1", "2", "3"],
    ["4", "5", "6"],
    ["7", "8", "9"],
  ];

  return (
    <View style={styles.wrap}>
      <Animated.View style={[styles.dots, shakeStyle]} accessibilityLabel={t("lock.pinDots", { count: pin.length })}>
        {dots}
      </Animated.View>
      {/* Wrong PIN, or (too many) how long to wait */}
      <Text style={[styles.wrongText, { opacity: wrong || waitLeft > 0 ? 1 : 0 }]}>
        {waitLeft > 0 ? t("lock.waitPin", { seconds: waitLeft }) : t("lock.wrongPin")}
      </Text>
      {rows.map((row) => (
        <View key={row[0]} style={styles.row}>
          {row.map((digit) => (
            <View key={digit}>{renderKey({ label: digit, onPress: () => addDigit(digit), a11y: digit })}</View>
          ))}
        </View>
      ))}
      <View style={styles.row}>
        {props.onSubmit !== undefined
          ? renderKey({ icon: "check", onPress: pin.length >= MIN_LENGTH ? submit : () => {}, a11y: t("lock.pinOk") })
          : renderKey({ icon: "fingerprint", onPress: props.onFingerprint, a11y: t("lock.useFingerprint") })}
        {renderKey({ label: "0", onPress: () => addDigit("0"), a11y: "0" })}
        {renderKey({ icon: "backspace", onPress: pin.length > 0 ? removeDigit : () => {}, a11y: t("lock.deleteDigit") })}
      </View>
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    wrap: {
      alignItems: "center",
      gap: 12,
    },
    dots: {
      flexDirection: "row",
      gap: 14,
      minHeight: 16,
    },
    dot: {
      width: 14,
      height: 14,
      borderRadius: 7,
      borderWidth: 2,
      borderColor: colors.textMuted,
    },
    dotOn: {
      backgroundColor: colors.green,
      borderColor: colors.green,
    },
    dotWrong: {
      borderColor: colors.red,
    },
    wrongText: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.red,
      marginBottom: 2,
    },
    row: {
      flexDirection: "row",
      gap: 22,
    },
    key: {
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
    },
    keyPressed: {
      backgroundColor: colors.greenBg,
      transform: [{ scale: 0.94 }],
    },
    keyText: {
      fontSize: font(26),
      fontFamily: fonts.title,
      color: colors.text,
    },
  });
}

import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";

import Icon from "@/components/Icon";
import { keyTap, scanError } from "@/feedback";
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

type PinPadProps = {
  check: (pin: string) => Promise<boolean>;
  onSuccess: () => void;
  onFingerprint?: () => void; // shows the 👆 key when given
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

  async function addDigit(digit: string) {
    if (pin.length >= MAX_LENGTH) {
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
    if (next.length < MIN_LENGTH) {
      return;
    }
    try {
      if (await props.check(next)) {
        setPin("");
        props.onSuccess();
        return;
      }
    } catch (error) {
      console.log("Couldn't check the PIN:", error);
    }
    if (next.length >= MAX_LENGTH) {
      showWrong();
    } else {
      // Maybe they're still typing a longer PIN: wait a moment first
      timer.current = setTimeout(showWrong, WRONG_AFTER_MS);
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
  function renderKey(keyProps: { label?: string; icon?: "backspace" | "fingerprint"; onPress?: () => void; a11y: string }) {
    if (keyProps.onPress === undefined) {
      return <View style={{ width: keySize, height: keySize }} />; // an empty spot
    }
    return (
      <Pressable
        onPress={keyProps.onPress}
        style={({ pressed }) => [
          styles.key,
          { width: keySize, height: keySize, borderRadius: keySize / 2 },
          pressed ? styles.keyPressed : null,
        ]}
        accessibilityRole="button"
        accessibilityLabel={keyProps.a11y}
      >
        {keyProps.icon !== undefined ? (
          <Icon name={keyProps.icon} size={font(26)} color={keyProps.icon === "fingerprint" ? colors.green : colors.text} />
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
      <Text style={[styles.wrongText, { opacity: wrong ? 1 : 0 }]}>{t("lock.wrongPin")}</Text>
      {rows.map((row) => (
        <View key={row[0]} style={styles.row}>
          {row.map((digit) => (
            <View key={digit}>{renderKey({ label: digit, onPress: () => addDigit(digit), a11y: digit })}</View>
          ))}
        </View>
      ))}
      <View style={styles.row}>
        {renderKey({ icon: "fingerprint", onPress: props.onFingerprint, a11y: t("lock.useFingerprint") })}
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

import { ReactNode, useEffect } from "react";
import { StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";

import { fonts, minTap, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// A text box with a label above it, an optional "₱" in front, and an error
// line under it. 48 px tall at least, big text.
//   <Input label="Price" prefix="₱" keyboardType="decimal-pad"
//          value={priceText} onChangeText={setPriceText} />
//
// `TextInputProps` = every prop a normal TextInput takes (value, onChangeText,
// keyboardType, placeholder…). `&` adds our own props on top.
type InputProps = TextInputProps & {
  label?: string;
  prefix?: string; // e.g. "₱"
  error?: string | null; // shown in red under the box
  right?: ReactNode; // something at the right end, e.g. a Scan button
  containerStyle?: StyleProp<ViewStyle>; // layout from the screen, e.g. { flex: 1 }
  // Change this number to shake the box once (a wrong amount), like the PIN dots
  shake?: number;
};

export default function Input(props: InputProps) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);

  // Take OUR props out; `...inputProps` = everything else, passed to the TextInput
  const { label, prefix, error, right, containerStyle, style, shake, ...inputProps } = props;

  // The shake: a quick left-right-left (200 ms), only when `shake` changes
  const shakeX = useSharedValue(0);
  useEffect(() => {
    if (shake !== undefined && shake > 0) {
      shakeX.value = withSequence(
        withTiming(-8, { duration: 50 }),
        withTiming(8, { duration: 50 }),
        withTiming(-5, { duration: 50 }),
        withTiming(0, { duration: 50 })
      );
    }
  }, [shake]);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shakeX.value }] }));
  const hasError = error !== undefined && error !== null && error !== "";

  return (
    <View style={containerStyle}>
      {label !== undefined ? <Text style={styles.label}>{label}</Text> : null}
      <Animated.View style={[styles.box, hasError ? styles.boxError : null, shakeStyle]}>
        {prefix !== undefined ? <Text style={styles.prefix}>{prefix}</Text> : null}
        <TextInput
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={label}
          {...inputProps}
          style={[styles.input, style]}
        />
        {right}
      </Animated.View>
      {hasError ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    label: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.textSoft,
      marginBottom: 4,
    },
    box: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: minTap,
      paddingHorizontal: 12,
      borderRadius: radius.medium,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    boxError: {
      borderColor: colors.red,
    },
    prefix: {
      fontSize: font(16),
      fontFamily: fonts.money,
      color: colors.textSoft,
      marginRight: 4,
    },
    input: {
      flex: 1,
      paddingVertical: 10,
      fontSize: font(16),
      fontFamily: fonts.body,
      color: colors.text,
    },
    error: {
      fontSize: font(13),
      color: colors.red,
      marginTop: 4,
    },
  });
}

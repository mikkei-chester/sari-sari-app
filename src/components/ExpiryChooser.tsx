import { Dispatch, SetStateAction } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";

import Icon from "@/components/Icon";
import RepeatPressable from "@/components/RepeatPressable";
import { expiryChoices } from "@/expiry";
import { addDays, promiseDateLabel } from "@/promise";
import { fonts, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// The expiry date chooser: No date / 1 week ... 1 year chips, then − / + one
// day (hold to keep going) to match the date printed on the pack.
// Used by the restock on a product's screen and by Add Item's step 3.
// It keeps no date itself: the screen holds it with useState and passes
// its setter as onChange. null = "No date".
type ExpiryChooserProps = {
  value: string | null; // "2026-12-20" or null
  // Dispatch<SetStateAction<...>> = the type of a useState setter: it takes
  // a new value OR a function "(current) => new value" (needed for holding
  // − / +, see moveDay)
  onChange: Dispatch<SetStateAction<string | null>>;
};

export default function ExpiryChooser(props: ExpiryChooserProps) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const value = props.value;

  // One day earlier / later. Holding − / + calls this many times before the
  // screen redraws, so it starts from the NEWEST date (the function form),
  // not the one this screen drew with.
  function moveDay(by: number) {
    props.onChange((current) => (current === null ? null : addDays(current, by)));
  }

  return (
    <View style={styles.box}>
      <View style={styles.chipRow}>
        <Pressable
          style={[styles.chip, value === null ? styles.chipOn : null]}
          onPress={() => props.onChange(null)}
          hitSlop={4}
          accessibilityRole="button"
          accessibilityState={{ selected: value === null }}
        >
          <Text style={[styles.chipText, value === null ? styles.chipTextOn : null]}>{t("expiry.noDate")}</Text>
        </Pressable>
        {expiryChoices().map((choice) => (
          <Pressable
            key={choice.labelKey}
            style={[styles.chip, value === choice.date ? styles.chipOn : null]}
            onPress={() => props.onChange(choice.date)}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityState={{ selected: value === choice.date }}
          >
            <Text style={[styles.chipText, value === choice.date ? styles.chipTextOn : null]}>{t(choice.labelKey)}</Text>
          </Pressable>
        ))}
      </View>
      {/* A date is picked: move it one day at a time until it matches the pack */}
      {value !== null ? (
        <>
          <View style={styles.dateRow}>
            <RepeatPressable
              style={styles.stepButton}
              onStep={() => moveDay(-1)}
              hitSlop={6}
              accessibilityLabel={t("expiry.dayEarlier")}
            >
              <Icon name="remove" size={20} color={colors.textSoft} />
            </RepeatPressable>
            <Text style={styles.date}>{t("expiry.on", { date: promiseDateLabel(value) })}</Text>
            <RepeatPressable
              style={[styles.stepButton, styles.stepPlus]}
              onStep={() => moveDay(1)}
              hitSlop={6}
              accessibilityLabel={t("expiry.dayLater")}
            >
              <Icon name="add" size={20} color={colors.green} />
            </RepeatPressable>
          </View>
          <Text style={styles.hint}>{t("expiry.hint")}</Text>
        </>
      ) : null}
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    box: {
      gap: 8,
    },
    chipRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      gap: 6,
    },
    chip: {
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
    },
    chipOn: {
      backgroundColor: colors.green,
      borderColor: colors.green,
    },
    chipText: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.text,
    },
    chipTextOn: {
      color: colors.white,
    },
    dateRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
    },
    stepButton: {
      width: 34,
      height: 34,
      borderRadius: radius.small,
      backgroundColor: colors.greyBg,
      alignItems: "center",
      justifyContent: "center",
    },
    stepPlus: {
      backgroundColor: colors.greenBg,
    },
    date: {
      flex: 1,
      textAlign: "center",
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.text,
    },
    hint: {
      fontSize: font(12),
      color: colors.textMuted,
      textAlign: "center",
    },
  });
}

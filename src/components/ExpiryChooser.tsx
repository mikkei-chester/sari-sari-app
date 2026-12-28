import { Dispatch, SetStateAction, useState } from "react";
import { useTranslation } from "react-i18next";
import { Keyboard, Pressable, StyleSheet, Text, View } from "react-native";

import Button from "@/components/Button";
import Icon from "@/components/Icon";
import DateWheel from "@/components/DateWheel";
import SarryIcon from "@/components/SarryIcon";
import Sheet from "@/components/Sheet";
import { localDateText } from "@/dates";
import { expiryChoices, expiryStatus } from "@/expiry";
import { promiseDateLabel } from "@/promise";
import { fonts, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// The expiry date line: "Expires  No date ›" (or "Sun, Dec 20 ›").
// It is one short line on purpose, so it fits right under the box being
// typed in and stays visible above the keyboard. Tapping it closes the
// keyboard and opens a sheet: quick chips (1 week ... 1 year) on top and a
// Day | Month | Year wheel (DateWheel) to match the date printed on the pack.
// Used by the restock on a product's screen and by Add Item's step 3.
// The screen holds the date with useState and passes its setter as onChange.
type ExpiryChooserProps = {
  value: string | null; // "2026-12-20", or null = No date
  // Dispatch<SetStateAction<...>> = the type of a useState setter
  onChange: Dispatch<SetStateAction<string | null>>;
};

export default function ExpiryChooser(props: ExpiryChooserProps) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  // The date being picked in the sheet. It only becomes the real one on
  // "Set date", so Close leaves the old date alone. null = nothing picked yet.
  const [draft, setDraft] = useState<string | null>(null);

  function openSheet() {
    Keyboard.dismiss(); // the stock box's keyboard would cover the sheet
    setDraft(props.value);
    setOpen(true);
  }

  // The line's date in orange when it's within 7 days, red when already past
  let dateColor = colors.text;
  if (props.value !== null) {
    const status = expiryStatus(props.value);
    if (status === "expired") {
      dateColor = colors.red;
    } else if (status === "soon") {
      dateColor = colors.orange;
    }
  }

  return (
    <>
      <Pressable
        style={({ pressed }) => [styles.line, pressed ? styles.pressed : null]}
        onPress={openSheet}
        accessibilityRole="button"
        accessibilityLabel={
          props.value === null ? t("expiry.lineNone") : t("expiry.on", { date: promiseDateLabel(props.value) })
        }
      >
        <SarryIcon name="calendar" size={22} />
        <Text style={styles.lineLabel}>{t("expiry.title")}</Text>
        <Text
          style={[styles.lineValue, props.value === null ? styles.lineValueNone : { color: dateColor }]}
          numberOfLines={1}
        >
          {props.value === null ? t("expiry.noDate") : promiseDateLabel(props.value)}
        </Text>
        <Icon name="chevron-right" size={20} color={colors.textMuted} />
      </Pressable>

      <Sheet visible={open} title={t("expiry.sheetTitle")} onClose={() => setOpen(false)}>
        <View style={styles.sheetBody}>
          {/* Quick choices: one tap gets close, the wheel fixes the day */}
          <View style={styles.chipRow}>
            {expiryChoices().map((choice) => (
              <Pressable
                key={choice.labelKey}
                style={[styles.chip, draft === choice.date ? styles.chipOn : null]}
                onPress={() => setDraft(choice.date)}
                hitSlop={4}
                accessibilityRole="button"
                accessibilityState={{ selected: draft === choice.date }}
              >
                <Text style={[styles.chipText, draft === choice.date ? styles.chipTextOn : null]}>{t(choice.labelKey)}</Text>
              </Pressable>
            ))}
          </View>

          {/* The wheels start on today until something is picked */}
          <DateWheel value={draft ?? localDateText(new Date())} onChange={setDraft} />

          <Text style={styles.sheetDate}>
            {draft === null ? t("expiry.wheelHint") : t("expiry.on", { date: promiseDateLabel(draft) })}
          </Text>

          <View style={styles.buttons}>
            <Button
              title={t("expiry.noDate")}
              color="grey"
              outline
              style={styles.flex1}
              onPress={() => {
                props.onChange(null);
                setOpen(false);
              }}
            />
            <Button
              title={t("expiry.setDate")}
              color="green"
              disabled={draft === null}
              style={styles.flex1}
              onPress={() => {
                props.onChange(draft);
                setOpen(false);
              }}
            />
          </View>
        </View>
      </Sheet>
    </>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    // A thing you choose, so it gets a border (cards don't)
    line: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      minHeight: 48,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: radius.medium,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    pressed: {
      opacity: 0.7,
    },
    lineLabel: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
    },
    lineValue: {
      flex: 1,
      textAlign: "right",
      fontSize: font(14),
      fontFamily: fonts.label,
    },
    lineValueNone: {
      color: colors.textMuted,
    },
    sheetBody: {
      gap: 12,
    },
    chipRow: {
      flexDirection: "row",
      flexWrap: "wrap",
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
    sheetDate: {
      textAlign: "center",
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    buttons: {
      flexDirection: "row",
      gap: 10,
    },
    flex1: {
      flex: 1,
    },
  });
}

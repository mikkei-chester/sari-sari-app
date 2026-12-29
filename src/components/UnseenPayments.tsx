import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";

import Button from "@/components/Button";
import Icon from "@/components/Icon";
import SarryIcon from "@/components/SarryIcon";
import Sheet from "@/components/Sheet";
import { getUnseenPayments, PAYMENT_METHODS, receiptNumber, setPaymentSeen, UnseenPayment } from "@/db";
import { clockTime, dayTitle } from "@/dates";
import { sarryError } from "@/dialog";
import { useRemembered } from "@/peek";
import { cardShadow, fonts, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// Home: GCash / Maya sales where the owner tapped "Not yet" on the receipt
// (or nothing). One quiet row, "2 payments to check ›"; it opens the list.
// Sarry isn't connected to GCash: it only remembers what the OWNER saw.
export default function UnseenPayments() {
  const db = useSQLiteContext();
  const { t } = useTranslation();
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const memory = useRemembered<UnseenPayment[]>("unseen-payments");
  const [open, setOpen] = useState(false);
  // The ones marked "I saw it" while the list is open. They stay in the list
  // until it closes, so a wrong tap can be undone right there.
  const [seenIds, setSeenIds] = useState<number[]>([]);

  async function load() {
    try {
      memory.remember(await getUnseenPayments(db));
    } catch (error) {
      console.log("Couldn't load the payments to check:", error);
    }
  }

  // Every time Home comes into view (also after a sale)
  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  // "I saw it" and its Undo. The button changes at once; if saving fails, it goes back.
  async function mark(payment: UnseenPayment, seen: boolean) {
    const without = (list: number[]) => list.filter((id) => id !== payment.id);
    setSeenIds((list) => (seen ? [...without(list), payment.id] : without(list)));
    try {
      await setPaymentSeen(db, payment.id, seen);
    } catch (error) {
      setSeenIds((list) => (seen ? without(list) : [...without(list), payment.id]));
      sarryError(error);
    }
  }

  function close() {
    setOpen(false);
    setSeenIds([]);
    load();
  }

  const payments = memory.data ?? [];
  if (payments.length === 0) {
    return null; // nothing to check: no row on Home
  }

  return (
    <>
      <Pressable style={styles.row} onPress={() => setOpen(true)} accessibilityRole="button">
        <SarryIcon name="phone" size={font(22)} />
        <Text style={styles.rowText}>{t("unseen.row", { count: payments.length })}</Text>
        <Icon name="chevron-right" size={font(20)} color={colors.textMuted} />
      </Pressable>

      <Sheet visible={open} title={t("unseen.title")} onClose={close} scroll>
        <Text style={styles.hint}>{t("unseen.hint")}</Text>
        {payments.map((payment) => {
          const seen = seenIds.includes(payment.id);
          const wallet = PAYMENT_METHODS.find((m) => m.method === payment.method)?.label ?? payment.method;
          return (
            <View key={payment.id} style={styles.payment}>
              <SarryIcon name={payment.method === "maya" ? "wallet-maya" : "wallet-gcash"} size={font(28)} />
              <View style={styles.flex1}>
                <Text style={styles.amount}>
                  {formatPeso(payment.total)} · {wallet}
                </Text>
                <Text style={styles.when}>
                  {dayTitle(payment.at)}, {clockTime(payment.at)} · {receiptNumber(payment.id)}
                </Text>
              </View>
              {seen ? (
                <Button title={t("unseen.undo")} color="grey" outline size="small" onPress={() => mark(payment, false)} />
              ) : (
                <Button title={t("unseen.sawIt")} color="green" size="small" onPress={() => mark(payment, true)} />
              )}
            </View>
          );
        })}
      </Sheet>
    </>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    flex1: {
      flex: 1,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      minHeight: 48,
      marginBottom: 12, // the gap to the tiles (the money card above has its own)
      paddingVertical: 8, // Extra large text wraps to 2 lines
      paddingHorizontal: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    rowText: {
      flex: 1,
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
    },
    hint: {
      marginBottom: 6,
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    payment: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      minHeight: 60,
      paddingVertical: 8,
      borderTopWidth: 1,
      borderTopColor: colors.divider,
    },
    amount: {
      fontSize: font(15),
      fontFamily: fonts.money,
      color: colors.text,
    },
    when: {
      marginTop: 2,
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
  });
}

import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useTranslation } from "react-i18next";
import { useCallback, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import EmptyState from "@/components/EmptyState";
import SarryIcon from "@/components/SarryIcon";
import SwipeRow from "@/components/SwipeRow";
import { usePinGate } from "@/components/PinGate";
import {
  changeReceiptMethod,
  deleteHistoryItem,
  getTransactions,
  getTransactionTotals,
  MethodTotals,
  PAYMENT_METHODS,
  PaymentMethod,
  receiptNumber,
  setSalesMethod,
  Transaction,
  undoSale,
} from "@/db";
import { cardShadow, Colors, fonts, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { clockTime, dayAndTime, dayTitle } from "@/dates";
import { sarryAlert } from "@/dialog";
import { listFade, stackIn } from "@/motion";
import { useRemembered } from "@/peek";

type KindFilter = "all" | "sale" | "payment";

// The colors of each payment method's pill. A function of the theme's
// colors, so the pills change in dark mode too.
function methodStyles(colors: Colors): Record<PaymentMethod, { label: string; color: string; background: string }> {
  return {
    cash: { label: "Cash", color: colors.green, background: colors.greenBg },
    gcash: { label: "GCash", color: colors.blue, background: colors.blueBg },
    maya: { label: "Maya", color: colors.purple, background: colors.purpleBg },
  };
}

// What this page remembers: the rows, and the totals of the whole period
type TransactionsPage = {
  list: Transaction[];
  totals: { sale: MethodTotals; payment: MethodTotals };
};

const NO_MONEY: MethodTotals = { cash: 0, gcash: 0, maya: 0 };

// This file is the route "/transactions": every sale and utang payment,
// newest first. Tap one to change how it was paid, or to void / delete it.
export default function TransactionsScreen() {
  const { colors } = useTheme();
  const METHOD_STYLE = methodStyles(colors);
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  // Owner PIN: voiding and deleting need it (if one is set)
  const { askPin, pinModal } = usePinGate();
  // The list as last seen (null = this screen hasn't been opened yet since
  // the app started). With it, the page draws at once instead of sliding in
  // empty and then filling: that swap looked like a redraw.
  const [days, setDays] = useState(1); // 1 = today, 7, 30
  const memory = useRemembered<TransactionsPage>("transactions-" + days);
  const list = memory.data !== null ? memory.data.list : null;
  const [kind, setKind] = useState<KindFilter>("all");

  async function load() {
    try {
      // Promise.all = read both at the same time, go on when both are done
      const [newList, newTotals] = await Promise.all([getTransactions(db, days), getTransactionTotals(db, days)]);
      memory.remember({ list: newList, totals: newTotals });
    } catch (error) {
      console.log("Couldn't load transactions:", error);
      memory.remember({ list: [], totals: { sale: NO_MONEY, payment: NO_MONEY } }); // show the screen anyway (empty)
    }
  }

  // [days] = also reload when the Today / 7 / 30 chips change
  useFocusEffect(
    useCallback(() => {
      load();
    }, [days])
  );

  // ── Tapping a row ──
  // Changing a utang sale here would make the sale and the utang disagree, and
  // the drawer's Cash expected would be wrong. The receipt handles both.
  function explainOnUtang() {
    sarryAlert(t("transactions.onUtangTitle"), t("transactions.onUtangMessage"), [
      { text: t("common.close"), style: "cancel" },
      { text: t("transactions.openReceipts"), onPress: () => router.push("/receipts") },
    ]);
  }

  function openActions(item: Transaction) {
    if (item.voidedAt !== null) {
      // Nothing to change on a voided sale: just say when it was voided
      sarryAlert(
        `${item.quantity} × ${item.title}`,
        t("transactions.voidedNote", { time: dayAndTime(item.voidedAt) }),
        [{ text: t("common.close"), style: "cancel" }]
      );
    } else if (item.kind === "sale" && item.onUtang) {
      explainOnUtang();
    } else if (item.kind === "sale") {
      sarryAlert(
        `${item.quantity} × ${item.title}`,
        `${formatPeso(item.amount)} · ${METHOD_STYLE[item.method].label}\n${dayAndTime(item.at)}`,
        [
          { text: t("common.close"), style: "cancel" },
          { text: t("transactions.voidSale"), style: "destructive", onPress: () => askPin(() => confirmVoid(item)) },
          // Last = on top: three buttons stand one under the other
          { text: t("transactions.changePayment"), onPress: () => chooseMethod(item) },
        ]
      );
    } else {
      sarryAlert(
        t("transactions.paymentTitle", { name: item.title }),
        `${formatPeso(item.amount)} · ${METHOD_STYLE[item.method].label}` +
          (item.reference !== null ? " · " + t("transactions.ref", { reference: item.reference }) : ""),
        [
          { text: t("common.close"), style: "cancel" },
          { text: t("transactions.deletePayment"), style: "destructive", onPress: () => askPin(() => confirmDeletePayment(item)) },
        ]
      );
    }
  }

  // Change how a sale was paid (e.g. it was GCash, not cash). A sale on a
  // receipt changes the whole receipt: one basket is paid one way, and the
  // two pages must not disagree.
  function chooseMethod(item: Transaction) {
    const receiptId = item.receiptId;
    sarryAlert(
      t("transactions.howPaid"),
      receiptId !== null
        ? t("transactions.wholeReceipt", { number: receiptNumber(receiptId) })
        : `${item.quantity} × ${item.title}`,
      PAYMENT_METHODS.map((m) => ({
        text: m.label,
        onPress: async () => {
          try {
            if (receiptId !== null) {
              await changeReceiptMethod(db, receiptId, m.method);
            } else {
              await setSalesMethod(db, [item.id], m.method);
            }
            await load();
          } catch (error) {
            sarryAlert(t("common.couldntSave"), String(error));
          }
        },
      })),
      { cancelable: true }
    );
  }

  // Void = the sale didn't happen: stock goes back, the sale is removed
  function confirmVoid(item: Transaction) {
    sarryAlert(
      t("transactions.voidTitle"),
      t("transactions.voidMessage", { item: `${item.quantity} × ${item.title}` }),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("transactions.void"),
          style: "destructive",
          onPress: async () => {
            try {
              await undoSale(db, {
                id: item.id,
                productId: item.otherId,
                productName: item.title,
                quantity: item.quantity,
              });
              await load();
            } catch (error) {
              sarryAlert(t("transactions.couldntVoid"), String(error));
            }
          },
        },
      ]
    );
  }

  function confirmDeletePayment(item: Transaction) {
    sarryAlert(
      t("transactions.deletePaymentTitle"),
      t("transactions.deletePaymentMessage", { name: item.title, amount: formatPeso(item.amount) }),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("common.delete"),
          style: "destructive",
          onPress: async () => {
            try {
              await deleteHistoryItem(db, "payment", item.id);
              await load();
            } catch (error) {
              sarryAlert(t("common.couldntDelete"), String(error));
            }
          },
        },
      ]
    );
  }

  // First time ever and still reading: a plain background for a moment
  // (~0.05 s). Never "No sales yet" before we know there are none.
  if (list === null || memory.data === null) {
    return <View style={styles.screen} />;
  }

  // The chips: sales only, payments only, or both
  const shown = list.filter((item) => kind === "all" || item.kind === kind);

  // Totals per payment method, for the chosen chip (All = sales + payments)
  const { sale, payment } = memory.data.totals;
  const totals: MethodTotals = { cash: 0, gcash: 0, maya: 0 };
  for (const m of PAYMENT_METHODS) {
    const fromSales = kind === "payment" ? 0 : sale[m.method];
    const fromPayments = kind === "sale" ? 0 : payment[m.method];
    totals[m.method] = fromSales + fromPayments;
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={shown}
        // voided sales have their own numbering, so their key says so
        keyExtractor={(item) => `${item.voidedAt !== null ? "voided" : item.kind}-${item.id}`}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          // The top block rises in first, then the rows follow (stack in)
          <Animated.View entering={stackIn(0)}>
            <View style={styles.chipRow}>
              {[1, 7, 30].map((d) => (
                <Chip
                  key={d}
                  label={d === 1 ? "Today" : `${d} days`}
                  active={days === d}
                  onPress={() => setDays(d)}
                />
              ))}
            </View>
            <View style={styles.chipRow}>
              <Chip label={t("transactionsScreen.all")} active={kind === "all"} onPress={() => setKind("all")} />
              <Chip label={t("transactionsScreen.sales")} active={kind === "sale"} onPress={() => setKind("sale")} />
              <Chip label={t("transactionsScreen.payments")} active={kind === "payment"} onPress={() => setKind("payment")} />
            </View>

            {/* How much came in each way */}
            <View style={styles.totalsCard}>
              {PAYMENT_METHODS.map((m) => (
                <View key={m.method} style={styles.totalBox}>
                  <Text style={styles.totalLabel}>{m.label}</Text>
                  <Text style={[styles.totalValue, { color: METHOD_STYLE[m.method].color }]}>
                    {formatPeso(totals[m.method])}
                  </Text>
                </View>
              ))}
            </View>
            <Text style={styles.hint}>{t("transactionsScreen.hint")}</Text>
          </Animated.View>
        }
        ListEmptyComponent={<EmptyState mascot="cash" icon="time-outline" title={t("empty.transactionsTitle")} message={t("empty.transactionsMessage")} />}
        renderItem={({ item, index }) => {
          // A date header when the day changes from the row above
          const day = item.at.slice(0, 10);
          const newDay = index === 0 || shown[index - 1].at.slice(0, 10) !== day;
          const style = METHOD_STYLE[item.method];
          const isSale = item.kind === "sale";
          const isVoided = item.voidedAt !== null;

          // listFade(index + 1): row 0 starts just after the top block
          return (
            <Animated.View entering={listFade(index + 1)}>
              {newDay ? <Text style={styles.dayHeader}>{dayTitle(day)}</Text> : null}
              {/* Swipe left = void the sale / delete the payment (asks the PIN, then "sure?") */}
              <SwipeRow
                // undefined = nothing to swipe to (it is already voided)
                right={isVoided ? undefined : {
                  icon: isSale ? "undo" : "delete",
                  label: isSale ? t("transactions.void") : t("common.delete"),
                  tone: "red",
                  onPress: () => {
                    if (isSale && item.onUtang) {
                      explainOnUtang();
                    } else if (isSale) {
                      askPin(() => confirmVoid(item));
                    } else {
                      askPin(() => confirmDeletePayment(item));
                    }
                  },
                }}
              >
                <Pressable
                  style={({ pressed }) => [styles.row, pressed ? styles.pressed : null]}
                  onPress={() => openActions(item)}
                  accessibilityRole="button"
                >
                  <View style={[styles.icon, { backgroundColor: isSale ? colors.greenBg : colors.purpleBg }]}>
                    <SarryIcon name={isSale ? "sell" : "expenses"} size={24} />
                  </View>
                  <View style={styles.flex1}>
                    <Text style={[styles.title, isVoided ? styles.crossed : null]} numberOfLines={1}>
                      {isSale ? `${item.quantity} × ${item.title}` : `Utang paid · ${item.title}`}
                    </Text>
                    <Text style={styles.time}>
                      {clockTime(item.at)}
                      {item.reference !== null ? ` · Ref ${item.reference}` : ""}
                    </Text>
                  </View>
                  <View style={styles.right}>
                    <Text style={[styles.amount, isVoided ? styles.crossed : null]}>{formatPeso(item.amount)}</Text>
                    {isVoided ? (
                      <Text style={[styles.pill, { color: colors.textSoft, backgroundColor: colors.greyBg }]}>
                        {t("transactions.voided")}
                      </Text>
                    ) : item.onUtang ? (
                      // No money came in yet, so not "Cash" (and not in the totals)
                      <Text style={[styles.pill, { color: colors.purple, backgroundColor: colors.purpleBg }]}>
                        {t("transactions.utang")}
                      </Text>
                    ) : (
                      <Text style={[styles.pill, { color: style.color, backgroundColor: style.background }]}>
                        {style.label}
                      </Text>
                    )}
                  </View>
                </Pressable>
              </SwipeRow>
            </Animated.View>
          );
        }}
      />
      {pinModal}
    </View>
  );
}

// A filter chip: filled green when chosen
function Chip(props: { label: string; active: boolean; onPress: () => void }) {
  const styles = useStyles(makeStyles);
  return (
    <Pressable
      style={[styles.chip, props.active ? styles.chipActive : null]}
      onPress={props.onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: props.active }}
    >
      <Text style={[styles.chipText, props.active ? styles.chipTextActive : null]}>{props.label}</Text>
    </Pressable>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
    },
    content: {
      padding: 12,
      paddingBottom: 32,
    },
    pressed: {
      opacity: 0.7,
    },
    chipRow: {
      flexDirection: "row",
      gap: 6,
      marginBottom: 8,
    },
    chip: {
      paddingVertical: 5,
      paddingHorizontal: 12,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    chipActive: {
      backgroundColor: colors.green,
      borderColor: colors.green,
    },
    chipText: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    chipTextActive: {
      color: colors.white,
    },
    totalsCard: {
      flexDirection: "row",
      padding: 10,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      marginBottom: 6,
      ...cardShadow,
    },
    totalBox: {
      flex: 1,
      alignItems: "center",
    },
    totalLabel: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
    totalValue: {
      fontSize: font(15),
      fontFamily: fonts.money,
    },
    hint: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginBottom: 4,
    },
    dayHeader: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textMuted,
      marginTop: 10,
      marginBottom: 4,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 10,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      marginBottom: 6,
      ...cardShadow,
    },
    icon: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: "center",
      justifyContent: "center",
    },
    flex1: {
      flex: 1,
    },
    title: {
      fontSize: font(15),
      fontFamily: fonts.bodySemibold, // product names, like on Home
      color: colors.text,
    },
    time: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
    right: {
      alignItems: "flex-end",
      gap: 2,
    },
    amount: {
      fontSize: font(15),
      fontFamily: fonts.money,
      color: colors.text,
    },
    crossed: {
      textDecorationLine: "line-through",
      color: colors.textMuted,
    },
    pill: {
      fontSize: font(11),
      fontFamily: fonts.label,
      paddingVertical: 1,
      paddingHorizontal: 8,
      borderRadius: 999,
      overflow: "hidden",
    },
  });
}

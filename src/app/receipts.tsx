import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import Badge from "@/components/Badge";
import Button from "@/components/Button";
import EmptyState from "@/components/EmptyState";
import Icon from "@/components/Icon";
import SarryIcon from "@/components/SarryIcon";
import PressableScale from "@/components/PressableScale";
import { usePinGate } from "@/components/PinGate";
import Sheet from "@/components/Sheet";
import { useShareSale } from "@/components/useShareSale";
import {
  changeReceiptMethod,
  getReceiptLines,
  getCustomerBalance,
  getReceipts,
  getReceiptsSummary,
  getVoidedReceiptLines,
  getVoidedReceipts,
  PAYMENT_METHODS,
  PaymentMethod,
  Receipt,
  ReceiptLine,
  receiptNumber,
  voidReceipt,
} from "@/db";
import { cardShadow, fonts, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { sarryAlert, sarryError } from "@/dialog";
import { clockTime, dayAndTime, dayTitle } from "@/dates";
import { listFade, stackIn } from "@/motion";
import { useRemembered } from "@/peek";

// Badge color for each way of paying
const METHOD_TONE: Record<PaymentMethod, "green" | "blue" | "purple"> = {
  cash: "green",
  gcash: "blue",
  maya: "purple",
};

// "gcash" → "GCash"
function methodLabel(method: PaymentMethod): string {
  const found = PAYMENT_METHODS.find((m) => m.method === method);
  return found !== undefined ? found.label : method;
}

// What this page remembers: the rows, and the count and total of the whole period
type ReceiptsPage = {
  list: Receipt[];
  count: number;
  total: number;
};

// This file is the route "/receipts" (More → Receipts): every customer's
// basket from Scan to sell and Counter Mode, newest first. Tap one to see
// what was bought, share it, change how it was paid, or void it.
export default function ReceiptsScreen() {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  // Voiding needs the owner PIN (if one is set)
  const { askPin, pinModal } = usePinGate();
  // Share asks Picture or Text (src/components/useShareSale.tsx)
  const { shareSale, slipDrawing } = useShareSale();

  const [days, setDays] = useState(1); // 1 = today, 7, 30
  // The receipts as last seen, so the page never slides in empty (null =
  // first open since the app started, still reading)
  const memory = useRemembered<ReceiptsPage>("receipts-" + days);
  const receipts = memory.data?.list ?? []; // ?? = "if null, use this instead"
  const loaded = memory.data !== null;
  // The open receipt (null = sheet closed) and its lines
  const [open, setOpen] = useState<Receipt | null>(null);
  const [lines, setLines] = useState<ReceiptLine[]>([]);

  async function load() {
    try {
      // Voided ones stay in the list (crossed out), in their own place:
      // receipt numbers only go up, so sorting by number is sorting by time
      const [kept, voided, summary] = await Promise.all([
        getReceipts(db, days),
        getVoidedReceipts(db, days),
        getReceiptsSummary(db, days),
      ]);
      const list = [...kept, ...voided].sort((a, b) => b.id - a.id);
      memory.remember({ list: list, count: summary.count, total: summary.total });
    } catch (error) {
      console.log("Couldn't load receipts:", error);
      memory.remember({ list: [], count: 0, total: 0 }); // show the screen anyway
    }
  }

  // [days] = load again when the Today / 7 / 30 chips change
  useFocusEffect(
    useCallback(() => {
      load();
    }, [days])
  );

  async function openReceipt(receipt: Receipt) {
    try {
      const read = receipt.voidedAt !== null ? getVoidedReceiptLines : getReceiptLines;
      setLines(await read(db, receipt.id));
      setOpen(receipt);
    } catch (error) {
      sarryError(error);
    }
  }

  async function chooseMethod(method: PaymentMethod) {
    if (open === null) {
      return;
    }
    // Optimistic: the chip changes at once; if saving fails, it goes back
    const before = open;
    // { ...open, method } = a copy of the receipt with the new method
    setOpen({ ...open, method: method, cashGiven: method === "cash" ? open.cashGiven : null });
    try {
      await changeReceiptMethod(db, before.id, method);
      await load();
    } catch (error) {
      setOpen(before);
      sarryError(error);
    }
  }

  function shareReceipt() {
    if (open === null) {
      return;
    }
    // The same words as the sale sheet's Share (src/saleRecord.ts): a sales
    // record with the "not an official receipt" line at the end
    shareSale({
      time: dayAndTime(open.at),
      lines: lines.map((line) => ({ count: line.quantity, name: line.name, price: line.priceEach })),
      total: open.total,
      paidBy: open.customerName !== null ? t("receipts.utangOf", { name: open.customerName }) : methodLabel(open.method),
      cashGiven: open.cashGiven,
      number: receiptNumber(open.id),
      utang: open.customerName !== null,
    });
  }

  function confirmVoid() {
    if (open === null) {
      return;
    }
    const receipt = open;
    askVoid(receipt);
  }

  // A utang receipt the customer already partly paid: after voiding they've
  // paid more than they owe. Say so first, with the amount.
  async function askVoid(receipt: Receipt) {
    let message = t("receipts.voidMessage", { total: formatPeso(receipt.total) });
    if (receipt.customerId !== null) {
      try {
        const after = (await getCustomerBalance(db, receipt.customerId)) - receipt.total;
        if (after < 0) {
          message = message + "\n\n" + t("utang.creditWarning", { name: receipt.customerName ?? "", amount: formatPeso(-after) });
        }
      } catch (error) {
        console.log("Couldn't check the balance:", error);
      }
    }
    sarryAlert(t("receipts.voidTitle"), message, [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("receipts.void"),
        style: "destructive",
        onPress: async () => {
          try {
            await voidReceipt(db, receipt.id);
            setOpen(null);
            await load();
          } catch (error) {
            sarryError(error);
          }
        },
      },
    ]);
  }

  const header = (
    <View>
      <View style={styles.chipRow}>
        {[1, 7, 30].map((d) => (
          <Pressable
            key={d}
            style={[styles.chip, days === d ? styles.chipActive : null]}
            onPress={() => setDays(d)}
            accessibilityRole="button"
            accessibilityState={{ selected: days === d }}
          >
            <Text style={[styles.chipText, days === d ? styles.chipTextActive : null]}>
              {d === 1 ? t("report.today") : t("receipts.daysChip", { count: d })}
            </Text>
          </Pressable>
        ))}
      </View>
      {/* The whole period, even if the list is cut. Voided ones don't count. */}
      {memory.data !== null && receipts.length > 0 ? (
        <Text style={styles.summary}>
          {t("receipts.summary", { count: memory.data.count, total: formatPeso(memory.data.total) })}
        </Text>
      ) : null}
    </View>
  );

  return (
    <View style={styles.screen}>
      <FlatList
        data={receipts}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.content}
        // Nothing until the first read is done (a moment, first open only),
        // then the top block rises in and the rows follow (stack in)
        ListHeaderComponent={loaded ? <Animated.View entering={stackIn(0)}>{header}</Animated.View> : null}
        ListEmptyComponent={
          loaded ? (
            <EmptyState mascot="receipt" icon="receipt-outline" title={t("receipts.empty")} message={t("receipts.emptyMessage")} />
          ) : null
        }
        renderItem={({ item, index }) => {
          // A date title when the day changes from the row above
          const day = item.at.slice(0, 10);
          const newDay = index === 0 || receipts[index - 1].at.slice(0, 10) !== day;
          return (
            <Animated.View entering={listFade(index + 1)}>
              {newDay ? <Text style={styles.dayHeader}>{dayTitle(day)}</Text> : null}
              <PressableScale
                style={styles.row}
                onPress={() => openReceipt(item)}
                accessibilityRole="button"
              >
                <View style={styles.icon}>
                  <SarryIcon name="receipts" size={font(26)} />
                </View>
                <View style={styles.flex1}>
                  <Text style={[styles.title, item.voidedAt !== null ? styles.crossed : null]} numberOfLines={1}>
                    {receiptNumber(item.id)} · {clockTime(item.at)}
                  </Text>
                  <Text style={styles.sub} numberOfLines={1}>
                    {t("receipts.pieces", { count: item.pieces })}
                  </Text>
                </View>
                <View style={styles.right}>
                  <Text style={[styles.amount, item.voidedAt !== null ? styles.crossed : null]}>{formatPeso(item.total)}</Text>
                  {item.voidedAt !== null ? (
                    <Badge text={t("receipts.voided")} tone="grey" />
                  ) : item.customerName !== null ? (
                    <Badge text={t("receipts.utangBadge")} tone="orange" />
                  ) : (
                    <Badge text={methodLabel(item.method)} tone={METHOD_TONE[item.method]} />
                  )}
                </View>
              </PressableScale>
            </Animated.View>
          );
        }}
      />

      {/* One receipt. `scroll`: a sale with many items pushed Share off screen */}
      <Sheet
        visible={open !== null}
        title={open !== null ? receiptNumber(open.id) : ""}
        onClose={() => setOpen(null)}
        scroll
      >
        {open !== null ? (
          <View>
            <Text style={styles.sheetTime}>{dayAndTime(open.at)}</Text>
            {lines.map((line, index) => (
              <View key={index} style={styles.line}>
                <Text style={[styles.lineName, styles.flex1]} numberOfLines={2}>
                  {line.quantity} × {line.name}
                </Text>
                <Text style={styles.lineAmount}>{formatPeso(line.quantity * line.priceEach)}</Text>
              </View>
            ))}
            <View style={[styles.line, styles.totalLine]}>
              <Text style={[styles.totalText, styles.flex1]}>{t("receipts.total")}</Text>
              <Text style={[styles.totalText, open.voidedAt !== null ? styles.crossed : null]}>{formatPeso(open.total)}</Text>
            </View>
            {/* Cash given and the change, if it was entered when paid */}
            {open.cashGiven !== null && open.cashGiven >= open.total ? (
              <View>
                <View style={styles.line}>
                  <Text style={[styles.lineName, styles.flex1]}>{t("receipts.cash")}</Text>
                  <Text style={styles.lineAmount}>{formatPeso(open.cashGiven)}</Text>
                </View>
                <View style={styles.line}>
                  <Text style={[styles.lineName, styles.flex1]}>{t("receipts.change")}</Text>
                  <Text style={styles.lineAmount}>{formatPeso(Math.round((open.cashGiven - open.total) * 100) / 100)}</Text>
                </View>
              </View>
            ) : null}

            {open.voidedAt !== null ? (
              // Read-only: it didn't happen, so nothing to change or share
              <Text style={styles.notOfficial}>
                {t("receipts.voidedNote", { time: dayAndTime(open.voidedAt) })}
              </Text>
            ) : (
              <View>
              {open.customerName !== null ? (
                <Text style={styles.utangNote}>{t("receipts.utangOf", { name: open.customerName })}</Text>
              ) : (
                // How it was paid: tap to change
                <View style={styles.methodRow}>
                  {PAYMENT_METHODS.map((m) => (
                    <Pressable
                      key={m.method}
                      style={[styles.chip, styles.flex1, open.method === m.method ? styles.chipActive : null]}
                      onPress={() => chooseMethod(m.method)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: open.method === m.method }}
                    >
                      <Text style={[styles.chipText, styles.center, open.method === m.method ? styles.chipTextActive : null]}>
                        {m.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}

              {/* Sarry isn't a BIR-registered POS: say it where the sale is shared */}
              <Text style={styles.notOfficial}>{t("disclaimer.saleRecord")}</Text>

              <View style={styles.sheetButtons}>
                <Button title={t("receipts.share")} mIcon="share" color="blue" outline style={styles.flex1} onPress={shareReceipt} />
                <Button
                  title={t("receipts.void")}
                  mIcon="block"
                  color="red"
                  outline
                  style={styles.flex1}
                  onPress={() => askPin(confirmVoid)}
                />
              </View>
              </View>
            )}
            {slipDrawing}
          </View>
        ) : null}
      </Sheet>
      {pinModal}
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
    },
    content: {
      padding: 14,
      paddingBottom: 32,
    },
    flex1: {
      flex: 1,
    },
    center: {
      textAlign: "center",
    },
    chipRow: {
      flexDirection: "row",
      gap: 6,
      marginBottom: 10,
    },
    chip: {
      paddingVertical: 8,
      paddingHorizontal: 14,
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
    summary: {
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textSoft,
      marginBottom: 4,
    },
    dayHeader: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textMuted,
      marginTop: 10,
      marginBottom: 6,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 12,
      marginBottom: 8,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    icon: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: colors.greenBg,
      alignItems: "center",
      justifyContent: "center",
    },
    title: {
      fontSize: font(15),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
    },
    sub: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginTop: 2,
    },
    right: {
      alignItems: "flex-end",
      gap: 4,
    },
    amount: {
      fontSize: font(16),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
      color: colors.text,
    },
    sheetTime: {
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginBottom: 10,
    },
    line: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingVertical: 6,
    },
    lineName: {
      fontSize: font(14),
      fontFamily: fonts.body,
      color: colors.text,
    },
    lineAmount: {
      fontSize: font(14),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
    },
    totalLine: {
      marginTop: 6,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    totalText: {
      fontSize: font(18),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
      color: colors.text,
    },
    utangNote: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.orange,
      marginTop: 12,
    },
    // A voided receipt: its number and amounts are struck through
    crossed: {
      textDecorationLine: "line-through",
      color: colors.textMuted,
    },
    // The small "not an official receipt" line above Share
    notOfficial: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
      textAlign: "center",
      marginTop: 12,
    },
    methodRow: {
      flexDirection: "row",
      gap: 6,
      marginTop: 12,
    },
    sheetButtons: {
      flexDirection: "row",
      gap: 8,
      marginTop: 16,
    },
  });
}

import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Modal, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { popIn } from "@/motion";
import { useQuickClose } from "@/useQuickClose";

import CheckDraw from "@/components/CheckDraw";
import RippleRing from "@/components/RippleRing";
import Button from "@/components/Button";
import ChangeCalculator from "@/components/ChangeCalculator";
import Gradient from "@/components/Gradient";
import PaymentQr from "@/components/PaymentQr";
import { changeReceiptMethod, PAYMENT_METHODS, PaymentMethod, receiptNumber } from "@/db";
import { cardShadow, fonts, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { sarryAlert } from "@/dialog";

// One line on the receipt: "2 × Coke Mismo  ₱40.00"
export type ReceiptLine = {
  name: string;
  count: number;
  price: number; // for ONE
};

type ReceiptModalProps = {
  visible: boolean;
  receiptId: number | null; // the saved receipt (More → Receipts); null = not saved
  time: string; // e.g. "Oct 22, 2026, 2:05 PM"
  lines: ReceiptLine[];
  total: number;
  startMethod: PaymentMethod; // how they paid when it opens (can be changed here)
  doneLabel: string; // "Done" / "Next customer"
  note?: string; // a small line under the Ref, e.g. "Saved in More → Receipts"
  onDone: () => void;
};

// The receipt after a basket is paid, like GCash's: a ✓ that pops in, the
// items, the total, how they paid (tap to change: saved right away), the
// change calculator for cash or my QR for GCash / Maya, Share and Done.
// Used by Scan to sell AND Counter Mode, so both look the same.
export default function ReceiptModal(props: ReceiptModalProps) {
  const { colors, mode } = useTheme();
  const dark = mode === "dark";
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets(); // the ✓ stays clear of the status bar
  const [method, setMethod] = useState<PaymentMethod>(props.startMethod);
  // Done hides the receipt first, so it goes at once (the next customer is waiting)
  const { shown, close } = useQuickClose(props.visible, props.onDone);

  // Every new receipt starts with the method it was paid with
  useEffect(() => {
    if (props.visible) {
      setMethod(props.startMethod);
    }
  }, [props.visible, props.receiptId]);

  // Tap Cash / GCash / Maya: save it on the receipt and its sales
  async function chooseMethod(chosen: PaymentMethod) {
    if (props.receiptId === null) {
      return;
    }
    // Optimistic: the chip changes at once; if saving fails, it goes back
    const before = method;
    setMethod(chosen);
    try {
      await changeReceiptMethod(db, props.receiptId, chosen);
    } catch (error) {
      setMethod(before);
      sarryAlert(t("receipt.couldntSaveMethod"), String(error));
    }
  }

  const receiptRef = props.receiptId !== null ? receiptNumber(props.receiptId) : "";
  const methodName = PAYMENT_METHODS.find((m) => m.method === method)?.label ?? method;

  // Send the receipt as text (Messenger, SMS...). "\n" = a new line.
  async function shareReceipt() {
    const lines = props.lines.map((line) => `${line.count} × ${line.name}  ${formatPeso(line.count * line.price)}`);
    const message =
      `Sarry · Receipt\n${props.time}\n\n` +
      `${lines.join("\n")}\n\n` +
      `TOTAL: ${formatPeso(props.total)}\n` +
      `Paid by: ${methodName}\n` +
      `Ref. ${receiptRef}\n\nSalamat po!`;
    try {
      await Share.share({ message: message });
    } catch (error) {
      sarryAlert(t("receipt.couldntShare"), String(error));
    }
  }

  return (
    <Modal visible={shown} animationType="none" onRequestClose={close}>
      {/* Fades in quickly; Done closes it at once, the next customer is waiting.
          Green gradient behind; the receipt scrolls if the QR makes it tall */}
      <Animated.View entering={FadeIn.duration(120)} style={styles.flex1}>
      {/* Dark mode: a deep green glow, not the bright green (it looked harsh
          under the dark card) */}
      <Gradient tone={dark ? "night" : "green"} style={styles.flex1}>
        <ScrollView
          contentContainerStyle={[
            styles.receiptScreen,
            { paddingTop: insets.top + 36, paddingBottom: insets.bottom + 20 },
          ]}
        >
          <View style={styles.receiptCard}>
            {/* Sale done, the one peak moment per customer: two white rings
                ripple out from the ✓ over the green, the ✓ circle pops in and
                its check draws itself. Done works at once; nothing waits. */}
            <RippleRing size={68} color={colors.white} delayMs={60} style={styles.checkRipple} />
            <RippleRing size={68} color={colors.white} delayMs={220} style={styles.checkRipple} />
            <Animated.View entering={popIn} style={styles.checkCircle}>
              <CheckDraw size={44} color={colors.green} ring={false} />
            </Animated.View>
            <Text style={styles.receiptTitle}>{t("receipt.sold")}</Text>
            <Text style={styles.receiptTime}>{props.time}</Text>

            <View style={styles.receiptLines}>
              {props.lines.map((line) => (
                <View key={line.name} style={styles.receiptLine}>
                  <Text style={styles.receiptItem} numberOfLines={1}>
                    {line.count} × {line.name}
                  </Text>
                  <Text style={styles.receiptAmount}>{formatPeso(line.count * line.price)}</Text>
                </View>
              ))}
            </View>

            <View style={styles.receiptTotalRow}>
              <Text style={styles.receiptTotalLabel}>{t("receipt.total")}</Text>
              <Text style={styles.receiptTotal}>{formatPeso(props.total)}</Text>
            </View>
            {/* How did they pay? Tap to change (saved right away) */}
            <Text style={styles.methodLabel}>{t("receipt.paidBy")}</Text>
            <View style={styles.methodRow}>
              {PAYMENT_METHODS.map((m) => (
                <Pressable
                  key={m.method}
                  style={[styles.methodChip, method === m.method ? styles.methodChipOn : null]}
                  onPress={() => chooseMethod(m.method)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: method === m.method }}
                >
                  <Text style={[styles.methodText, method === m.method ? styles.methodTextOn : null]}>{m.label}</Text>
                </Pressable>
              ))}
            </View>
            {/* Cash: how much change to give back */}
            {method === "cash" ? <ChangeCalculator total={props.total} /> : null}
            {/* GCash / Maya: my QR right here, for a walk-in customer to scan */}
            {method !== "cash" ? (
              <View style={styles.receiptQrBox}>
                {/* With the total inside the QR (or my plain QR picture) */}
                <PaymentQr
                  wallet={method === "maya" ? "maya" : "gcash"}
                  amount={props.total}
                  size={180}
                  emptyText={t("receipt.noQr")}
                />
                <Text style={styles.receiptQrHint}>{t("receipt.scanToPay", { amount: formatPeso(props.total) })}</Text>
              </View>
            ) : null}
            <Text style={styles.receiptRef}>Ref. {receiptRef}</Text>
            {props.note !== undefined ? <Text style={styles.receiptQrHint}>{props.note}</Text> : null}
          </View>

          <View style={styles.buttons}>
            <Button
              title={t("receipt.share")}
              mIcon="share"
              onColor="ghost"
              size="big"
              style={styles.flex1}
              onPress={shareReceipt}
            />
            {/* The one thing to tap next: white on the bright green; in dark
                mode a normal green button (white would glare) */}
            {dark ? (
              <Button title={props.doneLabel} color="green" size="big" style={styles.flex1} onPress={close} />
            ) : (
              <Button title={props.doneLabel} onColor="solid" size="big" style={styles.flex1} onPress={close} />
            )}
          </View>
        </ScrollView>
      </Gradient>
      </Animated.View>
    </Modal>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    flex1: {
      flex: 1,
    },
    buttons: {
      flexDirection: "row",
      gap: 8,
      marginTop: 10,
    },
    receiptScreen: {
      flexGrow: 1, // at least the whole screen, more if it needs to scroll
      justifyContent: "center",
      padding: 20,
    },
    receiptCard: {
      paddingTop: 44, // room for the ✓ circle
      paddingHorizontal: 18,
      paddingBottom: 18,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      marginBottom: 16,
    },
    checkRipple: {
      position: "absolute",
      top: -34, // exactly behind the ✓ circle
      alignSelf: "center",
    },
    checkCircle: {
      position: "absolute",
      top: -34, // half of it sticks out above the card
      alignSelf: "center",
      width: 68,
      height: 68,
      borderRadius: 34,
      borderWidth: 4,
      borderColor: colors.green,
      backgroundColor: colors.card,
      alignItems: "center",
      justifyContent: "center",
    },
    receiptTitle: {
      fontSize: font(22),
      fontFamily: fonts.title,
      color: colors.text,
      textAlign: "center",
    },
    receiptTime: {
      fontSize: font(13),
      color: colors.textMuted,
      textAlign: "center",
      marginBottom: 12,
    },
    receiptLines: {
      paddingVertical: 8,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: colors.dividerLight,
    },
    receiptLine: {
      flexDirection: "row",
      justifyContent: "space-between",
      paddingVertical: 4,
    },
    receiptItem: {
      flex: 1,
      fontSize: font(15),
      color: colors.text,
    },
    receiptAmount: {
      fontSize: font(15),
      color: colors.text,
    },
    receiptTotalRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 10,
    },
    receiptTotalLabel: {
      fontSize: font(16),
      fontFamily: fonts.label,
      color: colors.text,
    },
    receiptTotal: {
      fontSize: font(26),
      fontFamily: fonts.money,
      color: colors.green,
    },
    methodLabel: {
      fontSize: font(13),
      color: colors.textMuted,
      textAlign: "center",
      marginTop: 14,
      marginBottom: 6,
    },
    receiptQrBox: {
      alignItems: "center",
      marginTop: 12,
    },
    receiptQrHint: {
      fontSize: font(12),
      color: colors.textMuted,
      textAlign: "center",
      marginTop: 6,
    },
    methodRow: {
      flexDirection: "row",
      justifyContent: "center",
      gap: 8,
    },
    methodChip: {
      paddingVertical: 7,
      paddingHorizontal: 16,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
    },
    methodChipOn: {
      backgroundColor: colors.green,
      borderColor: colors.green,
    },
    methodText: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    methodTextOn: {
      color: colors.white,
    },
    receiptRef: {
      fontSize: font(12),
      color: colors.textMuted,
      textAlign: "center",
      marginTop: 10,
    },
  });
}

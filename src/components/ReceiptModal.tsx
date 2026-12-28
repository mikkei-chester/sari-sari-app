import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { popIn } from "@/motion";
import { useQuickClose } from "@/useQuickClose";

import CheckDraw from "@/components/CheckDraw";
import ReceiptEdge from "@/components/ReceiptEdge";
import RippleRing from "@/components/RippleRing";
import Stamp from "@/components/Stamp";
import Button from "@/components/Button";
import ChangeCalculator from "@/components/ChangeCalculator";
import Gradient from "@/components/Gradient";
import PaymentQr from "@/components/PaymentQr";
import { changeReceiptMethod, PAYMENT_METHODS, PaymentMethod, receiptNumber, setPaymentSeen, setReceiptCashGiven } from "@/db";
import { cardShadow, fonts, formatPeso, radius } from "@/theme";
import { useShareSale } from "@/components/useShareSale";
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
  startCashGiven?: number | null; // cash already entered before the receipt (Counter Mode's Sukli)
  doneLabel: string; // "Done" / "Next customer"
  note?: string; // a small line under the Ref, e.g. "Saved in More → Receipts"
  onDone: () => void;
  // "Add my QR", shown for GCash / Maya when no QR is saved. Left out in
  // Counter Mode: it must not lead to other screens.
  onAddQr?: () => void;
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

  // The cash the customer gave (from the change calculator). null = not entered.
  const [cashGiven, setCashGiven] = useState<number | null>(null);

  // GCash / Maya: did the owner see the money in their own GCash / Maya app?
  // Starts at "Not yet", so an unanswered one waits in the list on Home.
  const [paymentSeen, setPaymentSeenHere] = useState(false);

  // Every new receipt starts with the method it was paid with, and no cash entered
  // (unless Counter Mode already has an amount from its own Sukli sheet)
  useEffect(() => {
    if (props.visible) {
      setMethod(props.startMethod);
      setCashGiven(props.startCashGiven ?? null);
      setPaymentSeenHere(false);
    }
  }, [props.visible, props.receiptId]);

  // Typing an "Other" amount opens the keyboard, which used to cover the box,
  // the Sukli answer and Done. Same fix as Sheet.tsx: KeyboardAvoidingView
  // lifts the receipt only while the keyboard is open (`enabled`), then we
  // scroll to the bottom so the box, the answer and Done sit above the keyboard.
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const scrollRef = useRef<ScrollView>(null); // a "handle" on the ScrollView, to scroll it from code
  useEffect(() => {
    const showListener = Keyboard.addListener("keyboardDidShow", () => setKeyboardOpen(true));
    const hideListener = Keyboard.addListener("keyboardDidHide", () => setKeyboardOpen(false));
    return () => {
      showListener.remove();
      hideListener.remove();
    };
  }, []);

  // The ScrollView got shorter (the keyboard is up): show its bottom part
  function scrollDownIfTyping() {
    if (keyboardOpen) {
      scrollRef.current?.scrollToEnd({ animated: true });
    }
  }

  // True once the owner picked GCash / Maya here: the saved cash was cleared, so
  // the calculator must NOT start with the old amount when they go back to Cash.
  const [leftCash, setLeftCash] = useState(false);

  // Done: forget "leftCash" for the next receipt, then close
  function finish() {
    setLeftCash(false);
    close();
  }

  // "Add my QR": the sale is already saved, so close like Done, then open the
  // QR page. requestAnimationFrame = wait for the next screen refresh, because
  // close() also tells the screen one refresh later.
  function addQr() {
    finish();
    requestAnimationFrame(() => props.onAddQr?.());
  }

  // The calculator tells us the amount: keep it and save it on the receipt.
  // `await` waits for the database; try/catch so a failed save shows a message.
  async function saveCashGiven(amount: number | null) {
    setCashGiven(amount);
    if (props.receiptId === null) {
      return;
    }
    try {
      await setReceiptCashGiven(db, props.receiptId, amount);
    } catch (error) {
      sarryAlert(t("receipt.couldntSaveCash"), String(error));
    }
  }

  // Tap Cash / GCash / Maya: save it on the receipt and its sales
  async function chooseMethod(chosen: PaymentMethod) {
    if (props.receiptId === null) {
      return;
    }
    // Optimistic: the chip changes at once; if saving fails, it goes back
    const before = method;
    const seenBefore = paymentSeen;
    setMethod(chosen);
    if (chosen !== before) {
      setPaymentSeenHere(false); // another wallet: ask again (the database does the same)
    }
    try {
      await changeReceiptMethod(db, props.receiptId, chosen);
      // Not cash any more: changeReceiptMethod cleared the saved cash amount
      if (chosen !== "cash") {
        setCashGiven(null);
        setLeftCash(true);
      }
    } catch (error) {
      setMethod(before);
      setPaymentSeenHere(seenBefore);
      sarryAlert(t("receipt.couldntSaveMethod"), String(error));
    }
  }

  // "Did you see it in your GCash?" Yes / Not yet
  async function answerSeen(seen: boolean) {
    if (props.receiptId === null) {
      return;
    }
    const before = paymentSeen;
    setPaymentSeenHere(seen);
    try {
      await setPaymentSeen(db, props.receiptId, seen);
    } catch (error) {
      setPaymentSeenHere(before);
      sarryAlert(t("receipt.couldntSaveSeen"), String(error));
    }
  }

  // Share asks Picture or Text (src/components/useShareSale.tsx)
  const { shareSale, slipDrawing } = useShareSale();

  const receiptRef = props.receiptId !== null ? receiptNumber(props.receiptId) : "";
  const methodName = PAYMENT_METHODS.find((m) => m.method === method)?.label ?? method;

  // Send the sale (Messenger, SMS...): a sales record, not an official
  // receipt. The words are made in src/saleRecord.ts.
  function shareReceipt() {
    shareSale({
      time: props.time,
      lines: props.lines,
      total: props.total,
      paidBy: methodName,
      // Cash and change lines only for a cash sale
      cashGiven: method === "cash" ? cashGiven : null,
      number: receiptRef,
    });
  }

  return (
    <Modal visible={shown} animationType="none" onRequestClose={finish}>
      {/* Fades in quickly; Done closes it at once, the next customer is waiting.
          Green gradient behind; the receipt scrolls if the QR makes it tall */}
      <Animated.View entering={FadeIn.duration(120)} style={styles.flex1}>
      {/* Dark mode: a deep green glow, not the bright green (it looked harsh
          under the dark card) */}
      <Gradient tone={dark ? "night" : "green"} style={styles.flex1}>
        <KeyboardAvoidingView behavior="padding" enabled={keyboardOpen} style={styles.flex1}>
        <ScrollView
          ref={scrollRef}
          onLayout={scrollDownIfTyping}
          // One tap on Done / a chip works while typing (it used to only close the keyboard)
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag" // drag the receipt to put the keyboard away
          contentContainerStyle={[
            styles.receiptScreen,
            { paddingTop: insets.top + 36 },
          ]}
        >
          <View style={styles.receiptWrap}>
          <View style={styles.receiptCard}>
            {/* Sale done, the one peak moment per customer: two white rings
                ripple out from the ✓ over the green, the ✓ circle pops in and
                its check draws itself. Done works at once; nothing waits. */}
            <RippleRing size={68} color={colors.white} delayMs={60} style={styles.checkRipple} />
            <RippleRing size={68} color={colors.white} delayMs={220} style={styles.checkRipple} />
            <Animated.View entering={popIn} style={styles.checkCircle}>
              <CheckDraw size={44} color={colors.green} ring={false} />
            </Animated.View>
            <Stamp label="BAYAD" tone="green" style={styles.stamp} />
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
            {method === "cash" ? (
              <ChangeCalculator
                total={props.total}
                onGivenChange={saveCashGiven}
                initialGiven={leftCash ? null : props.startCashGiven}
              />
            ) : null}
            {/* GCash / Maya: my QR right here, for a walk-in customer to scan */}
            {method !== "cash" ? (
              <View style={styles.receiptQrBox}>
                {/* With the total inside the QR (or my plain QR picture) */}
                <PaymentQr
                  wallet={method === "maya" ? "maya" : "gcash"}
                  amount={props.total}
                  size={180}
                  emptyText={
                    props.onAddQr !== undefined ? t("receipt.noQrYet", { wallet: methodName }) : t("receipt.noQr")
                  }
                  hint={t("receipt.scanToPay", { amount: formatPeso(props.total) })}
                >
                  {/* No QR saved: a button to add it, and what to do for this sale */}
                  {props.onAddQr !== undefined ? (
                    <Button
                      title={t("customer.addMyQr")}
                      cartoon="qr"
                      color="blue"
                      outline
                      style={styles.addQr}
                      onPress={addQr}
                    />
                  ) : null}
                  <Text style={styles.receiptQrHint}>{t("receipt.askReference")}</Text>
                </PaymentQr>
              </View>
            ) : null}
            {/* Did the money arrive? Sarry can't see GCash, so the owner says */}
            {method !== "cash" && props.receiptId !== null ? (
              <View>
                <Text style={styles.methodLabel}>
                  {t("receipt.didYouSee", { amount: formatPeso(props.total), wallet: methodName })}
                </Text>
                <View style={styles.methodRow}>
                  {[true, false].map((answer) => (
                    <Pressable
                      key={String(answer)}
                      style={[styles.methodChip, paymentSeen === answer ? styles.methodChipOn : null]}
                      onPress={() => answerSeen(answer)}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityState={{ selected: paymentSeen === answer }}
                    >
                      <Text style={[styles.methodText, paymentSeen === answer ? styles.methodTextOn : null]}>
                        {answer ? t("receipt.seenYes") : t("receipt.seenNotYet")}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                {paymentSeen ? null : <Text style={styles.receiptQrHint}>{t("receipt.notYetHint")}</Text>}
              </View>
            ) : null}
            <Text style={styles.receiptRef}>{t("receipt.recordNo", { number: receiptRef })}</Text>
            <Text style={styles.receiptRef}>{t("disclaimer.saleRecord")}</Text>
            {props.note !== undefined ? <Text style={styles.receiptQrHint}>{props.note}</Text> : null}
          </View>
          {/* Perforated zig-zag tear edge along the bottom of the paper receipt */}
          <ReceiptEdge />
          </View>
        </ScrollView>

          {/* Outside the ScrollView: always in view, in the same place, however
              tall the receipt gets (Extra large + Sukli pushed Done off screen) */}
          <View style={[styles.buttons, { paddingBottom: keyboardOpen ? 10 : insets.bottom + 20 }]}>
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
              <Button title={props.doneLabel} color="green" size="big" style={styles.flex1} onPress={finish} />
            ) : (
              <Button title={props.doneLabel} onColor="solid" size="big" style={styles.flex1} onPress={finish} />
            )}
          </View>
        </KeyboardAvoidingView>
        {slipDrawing}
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
      paddingTop: 10,
      paddingHorizontal: 20,
    },
    // Starts at the top, not centered: centered, the receipt jumped up when the
    // Sukli box opened, and a tap meant for GCash landed on ₱20
    receiptScreen: {
      padding: 20,
      paddingBottom: 0,
    },
    receiptWrap: {
      marginBottom: 16,
    },
    receiptCard: {
      paddingTop: 44, // room for the ✓ circle
      paddingHorizontal: 18,
      paddingBottom: 18,
      borderTopLeftRadius: radius.large,
      borderTopRightRadius: radius.large,
      borderBottomLeftRadius: 0,
      borderBottomRightRadius: 0,
      backgroundColor: colors.card,
    },
    stamp: {
      position: "absolute",
      top: 14,
      right: 14,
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
    addQr: {
      marginTop: 10,
      marginBottom: 4,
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

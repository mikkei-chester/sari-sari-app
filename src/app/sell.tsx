import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, FlatList, Image, Modal, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import BarcodeScanner from "@/components/BarcodeScanner";
import Button from "@/components/Button";
import ChangeCalculator from "@/components/ChangeCalculator";
import Animated, { ZoomIn } from "react-native-reanimated";

import { askYesNo } from "@/confirm";
import { saleDone, scanError, scanOk } from "@/feedback";
import { isOverLimit } from "@/utang";
import Gradient from "@/components/Gradient";
import {
  addUtangEntry,
  CustomerWithBalance,
  getActiveProductByBarcode,
  getCustomersWithBalance,
  getSetting,
  PAYMENT_METHODS,
  PaymentMethod,
  receiptNumber,
  saveReceipt,
  sell,
  changeReceiptMethod,
  undoSale,
} from "@/db";
import { photoUri } from "@/photos";
import { cardShadow, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// One line on the "This customer" list
type SoldItem = {
  saleId: number;
  productId: number;
  name: string;
  price: number;
};

// "gcash" → "GCash" (for the receipt text)
function methodLabel(method: PaymentMethod): string {
  const found = PAYMENT_METHODS.find((m) => m.method === method);
  return found !== undefined ? found.label : method;
}

// How long the camera rests after each scan (milliseconds). 2000 = 2 seconds.
// Long enough to move the item away so one scan doesn't sell twice.
const PAUSE_MS = 2000;

// This file is the route "/sell": every scan sells 1.
export default function SellScreen() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  // Room for the phone's own bottom bar (◁ ○ □ buttons), so our buttons stay visible
  const insets = useSafeAreaInsets();

  // Is the camera looking for a code right now?
  const [scanning, setScanning] = useState(true);
  // What happened with the last scan (shown under the camera)
  const [message, setMessage] = useState("Scan an item to sell it.");
  const [messageIsError, setMessageIsError] = useState(false);
  // An unknown code we can offer to add. null = none.
  const [unknownCode, setUnknownCode] = useState<string | null>(null);
  // Everything sold to the current customer
  const [items, setItems] = useState<SoldItem[]>([]);
  // The "Put on utang" customer list: open or not, and who's on it
  const [pickerOpen, setPickerOpen] = useState(false);
  const [customers, setCustomers] = useState<CustomerWithBalance[]>([]);
  // The receipt popup after "Done", and the time printed on it
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [receiptTime, setReceiptTime] = useState("");
  // How this customer paid (chips on the receipt). Every sale starts as "cash".
  const [receiptMethod, setReceiptMethod] = useState<PaymentMethod>("cash");
  // My GCash / Maya QR picture for the chosen method (null = cash, or none saved)
  const [receiptQr, setReceiptQr] = useState<string | null>(null);
  // The saved receipt's id (More → Receipts). null = not saved yet.
  const [receiptId, setReceiptId] = useState<number | null>(null);

  // After a pause, turn the camera back on.
  // setTimeout(fn, ms) asks JavaScript to run fn later. The app keeps running
  // meanwhile (the event loop runs it when the time is up).
  // The `return` function runs if the screen closes first, so the timer is cancelled.
  useEffect(() => {
    if (scanning || unknownCode !== null || pickerOpen || receiptOpen) {
      return; // camera already on, or waiting for the user to decide
    }
    const timer = setTimeout(() => {
      setScanning(true);
    }, PAUSE_MS);
    return () => clearTimeout(timer);
  }, [scanning, unknownCode, pickerOpen, receiptOpen]);

  async function handleScanned(code: string) {
    setScanning(false); // rest the camera (the effect above turns it back on)
    try {
      const product = await getActiveProductByBarcode(db, code);

      if (product === null) {
        scanError();
        setUnknownCode(code);
        setMessage(`Unknown barcode: ${code}`);
        setMessageIsError(true);
        return;
      }

      const saleId = await sell(db, product, 1);
      if (saleId === null) {
        scanError();
        setMessage(`${product.name} is OUT of stock in the app. Not sold.`);
        setMessageIsError(true);
        return;
      }

      // Add to this customer's list: a NEW array with the new item at the end
      const newItem: SoldItem = {
        saleId: saleId,
        productId: product.id,
        name: product.name,
        price: product.price,
      };
      setItems([...items, newItem]);
      scanOk();
      if (product.trackStock) {
        setMessage(`Sold 1 × ${product.name} · ${product.stock - 1} left`);
      } else {
        setMessage(`Sold 1 × ${product.name}`);
      }
      setMessageIsError(false);
    } catch (error) {
      setMessage(`Couldn't sell: ${String(error)}`);
      setMessageIsError(true);
    }
  }

  // Undo the last item on this customer's list
  async function handleUndo() {
    if (items.length === 0) {
      return;
    }
    const last = items[items.length - 1];
    try {
      await undoSale(db, {
        id: last.saleId,
        productId: last.productId,
        productName: last.name,
        quantity: 1,
      });
      // .slice(0, -1) = a new array without the last item
      setItems(items.slice(0, -1));
      setMessage(`Undone: ${last.name}`);
      setMessageIsError(false);
    } catch (error) {
      Alert.alert("Couldn't undo", String(error));
    }
  }

  function newCustomer() {
    setItems([]);
    setMessage("Scan an item to sell it.");
    setMessageIsError(false);
  }

  // "Done": save the receipt and show it (if anything was sold), then start over
  async function finishCustomer() {
    if (items.length === 0) {
      newCustomer();
      return;
    }
    try {
      // Paid in cash unless they tap GCash / Maya on the receipt
      const id = await saveReceipt(db, items.map((item) => item.saleId), "cash");
      setReceiptId(id);
    } catch (error) {
      Alert.alert("Couldn't save the receipt", String(error));
      return;
    }
    // The time on the receipt, e.g. "Oct 18, 2026, 2:05 PM"
    setReceiptTime(
      new Date().toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })
    );
    setReceiptMethod("cash"); // new receipt: cash unless they tap GCash/Maya
    setReceiptQr(null);
    setReceiptOpen(true);
    saleDone();
  }

  // Tap Cash / GCash / Maya on the receipt: save it on the receipt and its sales
  async function chooseMethod(method: PaymentMethod) {
    if (receiptId === null) {
      return;
    }
    try {
      await changeReceiptMethod(db, receiptId, method);
      setReceiptMethod(method);
      // GCash / Maya: show my QR on the receipt, so they can scan and pay now
      if (method === "cash") {
        setReceiptQr(null);
      } else {
        setReceiptQr(await getSetting(db, method === "maya" ? "qr_maya" : "qr_gcash"));
      }
    } catch (error) {
      Alert.alert("Couldn't save the payment method", String(error));
    }
  }

  function closeReceipt() {
    setReceiptOpen(false);
    setReceiptId(null);
    newCustomer();
  }

  // Send the receipt as text (Messenger, SMS...). "\n" = a new line.
  async function shareReceipt() {
    const lines = groupItems().map((c) => {
      return `${c.count} × ${c.name}  ${formatPeso(c.count * c.price)}`;
    });
    const message =
      `Sarry · Receipt\n${receiptTime}\n\n` +
      `${lines.join("\n")}\n\n` +
      `TOTAL: ${formatPeso(total)}\n` +
      `Paid by: ${methodLabel(receiptMethod)}\n` +
      `Ref. ${receiptRef}\n\nSalamat po!`;
    try {
      await Share.share({ message: message });
    } catch (error) {
      Alert.alert("Couldn't share", String(error));
    }
  }

  // Open the customer list (camera pauses while it's open)
  async function openPicker() {
    try {
      const loaded = await getCustomersWithBalance(db);
      setCustomers(loaded);
      setScanning(false);
      setPickerOpen(true);
    } catch (error) {
      Alert.alert("Couldn't load customers", String(error));
    }
  }

  // Turn this customer's items into one line, e.g. "Coke Mismo ×2, Skyflakes"
  // The items grouped by name: [{ name: "Coke Mismo", count: 2, price: 20 }, ...]
  function groupItems(): { name: string; count: number; price: number }[] {
    // `counts` is a normal local array (not state), so changing it here is fine.
    const counts: { name: string; count: number; price: number }[] = [];
    for (const item of items) {
      // .find gives the first match, or undefined if there is none
      const existing = counts.find((c) => c.name === item.name);
      if (existing !== undefined) {
        existing.count = existing.count + 1;
      } else {
        counts.push({ name: item.name, count: 1, price: item.price });
      }
    }
    return counts;
  }

  // Turn this customer's items into one line, e.g. "Coke Mismo ×2, Skyflakes"
  function describeItems(): string {
    const parts = groupItems().map((c) => {
      return c.count > 1 ? `${c.name} ×${c.count}` : c.name;
    });
    // .join(", ") glues the parts with a comma between them
    return parts.join(", ");
  }

  async function putOnUtang(customer: CustomerWithBalance) {
    // Over their utang limit? Ask first.
    if (isOverLimit(customer.balance, total, customer.utangLimit)) {
      const ok = await askYesNo(
        t("customer.overLimitTitle"),
        t("customer.overLimitMessage", {
          name: customer.name,
          after: formatPeso(customer.balance + total),
          limit: formatPeso(customer.utangLimit ?? 0),
        }),
        t("customer.addAnyway"),
        t("common.cancel")
      );
      if (!ok) {
        return;
      }
    }
    try {
      // The items are already sold (stock down, sales saved).
      // This only writes down who still has to pay for them.
      // Keep it as a receipt, marked with who owes it, and link the utang to
      // that receipt (voiding the receipt then also removes the utang)
      const receiptId = await saveReceipt(db, items.map((item) => item.saleId), "cash", customer.id);
      await addUtangEntry(db, customer.id, describeItems(), total, true, receiptId); // from a sale
      setPickerOpen(false);
      Alert.alert(
        "Put on utang",
        `${formatPeso(total)} added to ${customer.name}'s utang.`
      );
      newCustomer();
    } catch (error) {
      Alert.alert("Couldn't save the utang", String(error));
    }
  }

  function skipUnknown() {
    setUnknownCode(null); // the effect turns the camera back on after the pause
    setMessage("Scan an item to sell it.");
    setMessageIsError(false);
  }

  // Add up this customer's total
  let total = 0;
  for (const item of items) {
    total = total + item.price;
  }

  // The receipt's number, e.g. "R-000012" (the same one More → Receipts shows)
  const receiptRef = receiptId !== null ? receiptNumber(receiptId) : "";

  return (
    <View style={[styles.screen, { paddingBottom: 16 + insets.bottom }]}>
      {/* Camera in a rounded frame. While it rests: a ✓ (sold) or ✕ (problem) */}
      <View style={styles.cameraArea}>
        {scanning ? (
          <BarcodeScanner onScanned={handleScanned} />
        ) : (
          <View style={styles.pausedBox}>
            <Ionicons
              name={messageIsError ? "close-circle" : "checkmark-circle"}
              size={64}
              color={messageIsError ? colors.red : colors.green}
            />
          </View>
        )}
      </View>

      {/* What happened with the last scan, as a colored pill */}
      <View style={[styles.messagePill, messageIsError ? styles.messageError : styles.messageOk]}>
        <Text style={[styles.messageText, { color: messageIsError ? colors.red : colors.green }]}>
          {message}
        </Text>
      </View>

      {/* Unknown code: offer to add it (selling stops until a choice is made) */}
      {unknownCode !== null ? (
        <View style={styles.buttons}>
          <Button
            title="Add product"
            icon="add-circle-outline"
            color="green"
            style={styles.flex1}
            onPress={() => {
              const code = unknownCode;
              skipUnknown();
              router.push({ pathname: "/add", params: { barcode: code } });
            }}
          />
          <Button title="Skip" color="grey" outline style={styles.flex1} onPress={skipUnknown} />
        </View>
      ) : null}

      {/* "This customer": like a bottom sheet with the total and the items */}
      <View style={styles.sheet}>
        <View style={styles.sheetTop}>
          <View>
            <Text style={styles.sheetLabel}>This customer</Text>
            <Text style={styles.sheetCount}>
              {items.length} item{items.length === 1 ? "" : "s"}
            </Text>
          </View>
          <Text style={styles.total}>{formatPeso(total)}</Text>
        </View>

        <FlatList
          style={styles.list}
          // Newest on top: a reversed COPY (.reverse() alone would change `items`)
          data={[...items].reverse()}
          keyExtractor={(item) => item.saleId.toString()}
          ListEmptyComponent={<Text style={styles.empty}>Scan the first item.</Text>}
          renderItem={({ item }) => (
            <View style={styles.row}>
              <Text style={styles.itemName} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.itemPrice}>{formatPeso(item.price)}</Text>
            </View>
          )}
        />

        <View style={styles.buttons}>
          <Button
            title="Undo"
            icon="arrow-undo-outline"
            color="grey"
            outline
            size="small"
            disabled={items.length === 0}
            style={styles.flex1}
            onPress={handleUndo}
          />
          <Button
            title="Utang"
            icon="people-outline"
            color="purple"
            size="small"
            disabled={items.length === 0}
            style={styles.flex1}
            onPress={openPicker}
          />
          <Button
            title="Done"
            icon="receipt-outline"
            color="green"
            size="small"
            style={styles.flex1}
            onPress={finishCustomer}
          />
        </View>
      </View>

      {/* The receipt after "Done", like GCash's: ✓ on top, the items, the total */}
      <Modal visible={receiptOpen} animationType="slide" onRequestClose={closeReceipt}>
        {/* Green gradient behind; the receipt scrolls if the QR makes it tall */}
        <Gradient tone="green" style={styles.flex1}>
          <ScrollView contentContainerStyle={styles.receiptScreen}>
          <View style={styles.receiptCard}>
            {/* The ✓ sits half above the card */}
            {/* The ✓ pops in: grows, goes a bit too big, settles (a "spring") */}
            <Animated.View entering={ZoomIn.springify().damping(9).delay(150)} style={styles.checkCircle}>
              <Ionicons name="checkmark" size={34} color={colors.green} />
            </Animated.View>
            <Text style={styles.receiptTitle}>Sold</Text>
            <Text style={styles.receiptTime}>{receiptTime}</Text>

            <View style={styles.receiptLines}>
              {groupItems().map((c) => (
                <View key={c.name} style={styles.receiptLine}>
                  <Text style={styles.receiptItem} numberOfLines={1}>
                    {c.count} × {c.name}
                  </Text>
                  <Text style={styles.receiptAmount}>{formatPeso(c.count * c.price)}</Text>
                </View>
              ))}
            </View>

            <View style={styles.receiptTotalRow}>
              <Text style={styles.receiptTotalLabel}>Total</Text>
              <Text style={styles.receiptTotal}>{formatPeso(total)}</Text>
            </View>
            {/* How did they pay? Tap to change (saved right away) */}
            <Text style={styles.methodLabel}>Paid by</Text>
            <View style={styles.methodRow}>
              {PAYMENT_METHODS.map((m) => (
                <Pressable
                  key={m.method}
                  style={[styles.methodChip, receiptMethod === m.method ? styles.methodChipOn : null]}
                  onPress={() => chooseMethod(m.method)}
                >
                  <Text style={[styles.methodText, receiptMethod === m.method ? styles.methodTextOn : null]}>
                    {m.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            {/* Cash: how much change to give back */}
            {receiptMethod === "cash" ? <ChangeCalculator total={total} /> : null}
            {/* GCash / Maya: my QR right here, for a walk-in customer to scan */}
            {receiptMethod !== "cash" ? (
              receiptQr !== null ? (
                <View style={styles.receiptQrBox}>
                  <Image source={{ uri: photoUri(receiptQr) }} style={styles.receiptQr} resizeMode="contain" />
                  <Text style={styles.receiptQrHint}>
                    Scan to pay {formatPeso(total)} · ask for the reference number
                  </Text>
                </View>
              ) : (
                <Text style={styles.receiptQrHint}>No QR saved yet: More → GCash / Maya QR</Text>
              )
            ) : null}
            <Text style={styles.receiptRef}>Ref. {receiptRef}</Text>
          </View>

          <View style={styles.buttons}>
            <Button
              title="Share"
              icon="share-social-outline"
              color="green"
              outline
              size="big"
              style={styles.flex1}
              onPress={shareReceipt}
            />
            <Button title="Done" color="green" size="big" style={styles.flex1} onPress={closeReceipt} />
          </View>
        </ScrollView>
        </Gradient>
      </Modal>

      {/* Pick who takes these items on utang */}
      <Modal
        visible={pickerOpen}
        animationType="slide"
        onRequestClose={() => setPickerOpen(false)}
      >
        <View style={[styles.picker, { paddingBottom: 16 + insets.bottom }]}>
          <Text style={styles.pickerTitle}>Put {formatPeso(total)} on whose utang?</Text>
          <FlatList
            data={customers}
            keyExtractor={(customer) => customer.id.toString()}
            ListEmptyComponent={
              <Text style={styles.empty}>No customers yet. Add them on the Utang screen first.</Text>
            }
            renderItem={({ item }) => (
              <Pressable
                style={({ pressed }) => [styles.pickerRow, pressed ? styles.pressed : null]}
                onPress={() => putOnUtang(item)}
              >
                <View style={styles.avatar}>
                  <Text style={styles.avatarLetter}>{item.name.charAt(0).toUpperCase()}</Text>
                </View>
                <Text style={styles.pickerName}>{item.name}</Text>
                {item.balance > 0 ? (
                  <Text style={styles.pickerOwes}>owes {formatPeso(item.balance)}</Text>
                ) : null}
              </Pressable>
            )}
          />
          <Button title="Cancel" color="grey" size="big" onPress={() => setPickerOpen(false)} />
        </View>
      </Modal>
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      padding: 16,
      // paddingBottom is set in the JSX, with the safe area added
    },
    pressed: {
      opacity: 0.7,
    },
    cameraArea: {
      height: 280,
      borderRadius: radius.large,
      overflow: "hidden", // keeps the camera inside the round corners
      backgroundColor: colors.black,
      // No alignItems here! "center" stops the camera from stretching,
      // so it ended up 0 pixels wide (black box). See vault bug note.
    },
    pausedBox: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: colors.card,
    },
    messagePill: {
      alignSelf: "center",
      marginTop: 10,
      paddingVertical: 6,
      paddingHorizontal: 14,
      borderRadius: 999,
    },
    messageOk: {
      backgroundColor: colors.greenBg,
    },
    messageError: {
      backgroundColor: colors.redBg,
    },
    messageText: {
      fontSize: font(15),
      fontWeight: "bold",
      textAlign: "center",
    },
    buttons: {
      flexDirection: "row",
      gap: 8,
      marginTop: 10,
    },
    flex1: {
      flex: 1,
    },
    sheet: {
      flex: 1,
      marginTop: 12,
      padding: 14,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    sheetTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingBottom: 8,
      borderBottomWidth: 1,
      borderBottomColor: colors.dividerLight,
    },
    sheetLabel: {
      fontSize: font(13),
      color: colors.textMuted,
    },
    sheetCount: {
      fontSize: font(16),
      fontWeight: "bold",
      color: colors.text,
    },
    total: {
      fontSize: font(28),
      fontWeight: "bold",
      color: colors.green,
    },
    list: {
      flex: 1,
    },
    row: {
      flexDirection: "row",
      justifyContent: "space-between",
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: colors.dividerLight,
    },
    itemName: {
      flex: 1,
      fontSize: font(15),
      color: colors.text,
    },
    itemPrice: {
      fontSize: font(15),
      fontWeight: "bold",
      color: colors.text,
    },
    empty: {
      fontSize: font(15),
      color: colors.textMuted,
      textAlign: "center",
      marginTop: 16,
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
      fontWeight: "bold",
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
      fontWeight: "bold",
      color: colors.text,
    },
    receiptTotal: {
      fontSize: font(26),
      fontWeight: "bold",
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
    receiptQr: {
      width: 180,
      height: 180,
      borderRadius: radius.medium,
      backgroundColor: colors.white, // QR codes need white to scan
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
      fontWeight: "bold",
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
    picker: {
      flex: 1,
      padding: 16,
      paddingTop: 48,
      backgroundColor: colors.background,
    },
    pickerTitle: {
      fontSize: font(20),
      fontWeight: "bold",
      color: colors.text,
      marginBottom: 12,
    },
    pickerRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      marginBottom: 8,
      ...cardShadow,
    },
    avatar: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: colors.purpleBg,
      alignItems: "center",
      justifyContent: "center",
    },
    avatarLetter: {
      fontSize: font(17),
      fontWeight: "bold",
      color: colors.purple,
    },
    pickerName: {
      flex: 1,
      fontSize: font(17),
      color: colors.text,
    },
    pickerOwes: {
      fontSize: font(13),
      color: colors.purple,
    },
  });
}

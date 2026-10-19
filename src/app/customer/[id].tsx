import Ionicons from "@expo/vector-icons/Ionicons";
import { Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  addPayment,
  addUtangEntry,
  Customer,
  deleteHistoryItem,
  getCustomerById,
  getSetting,
  getUtangHistory,
  HistoryItem,
  PAYMENT_METHODS,
  PaymentMethod,
  sell,
} from "@/db";
import Button from "@/components/Button";
import Card from "@/components/Card";
import KeyboardSafe from "@/components/KeyboardSafe";
import { usePinGate } from "@/components/PinGate";
import ProductPicker, { PickedItem } from "@/components/ProductPicker";
import { photoUri } from "@/photos";
import { cardShadow, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// This file is the route "/customer/[id]": one customer's utang.
export default function CustomerScreen() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const db = useSQLiteContext();
  // Owner PIN: askPin(action) asks for the PIN first, if one is set
  const { askPin, pinModal } = usePinGate();
  const params = useLocalSearchParams<{ id: string }>();
  const id = parseInt(params.id, 10);

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  // The "new utang" boxes
  const [description, setDescription] = useState("");
  const [amountText, setAmountText] = useState("");
  // The "payment" box
  const [paymentText, setPaymentText] = useState("");
  // The "choose products" popup
  const [pickerOpen, setPickerOpen] = useState(false);
  // How they pay: cash, or GCash/Maya with a reference number
  const [payMethod, setPayMethod] = useState<PaymentMethod>("cash");
  const [referenceText, setReferenceText] = useState("");
  // The QR popup: the picture's file name (null = closed)
  const [qrFile, setQrFile] = useState<string | null>(null);

  async function loadAll() {
    try {
      const found = await getCustomerById(db, id);
      setCustomer(found);
      const list = await getUtangHistory(db, id);
      setHistory(list);
    } catch (error) {
      console.log("Couldn't load customer:", error);
    }
    setLoaded(true);
  }

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [id])
  );

  // Balance = all utang − all payments (worked out from `history`, not stored)
  let totalTaken = 0;
  let totalPaid = 0;
  for (const item of history) {
    if (item.kind === "utang") {
      totalTaken = totalTaken + item.amount;
    } else {
      totalPaid = totalPaid + item.amount;
    }
  }
  // Round to centavos so 0.1 + 0.2 style float leftovers don't show as owing
  const balance = Math.round((totalTaken - totalPaid) * 100) / 100;

  // Products chosen in the popup: sell each one (stock down, sale saved),
  // then write ONE utang entry with what they took and the total
  async function handlePicked(items: PickedItem[]) {
    setPickerOpen(false);
    const parts: string[] = [];
    const failed: string[] = [];
    let total = 0;

    try {
      for (const item of items) {
        // sell() gives back null if there wasn't enough stock
        const saleId = await sell(db, item.product, item.quantity);
        if (saleId === null) {
          failed.push(item.product.name);
          continue;
        }
        parts.push(item.quantity > 1 ? `${item.product.name} ×${item.quantity}` : item.product.name);
        total = total + item.product.price * item.quantity;
      }

      if (parts.length > 0) {
        // true = from a sale: these items are already counted as sales
        await addUtangEntry(db, id, parts.join(", "), Math.round(total * 100) / 100, true);
      }
      await loadAll();

      if (failed.length > 0) {
        Alert.alert("Some items were not added", `Not enough stock: ${failed.join(", ")}.`);
      }
    } catch (error) {
      Alert.alert("Couldn't save the utang", String(error));
    }
  }

  async function handleAddUtang() {
    const cleanDescription = description.trim();
    const amount = parseFloat(amountText);

    if (isNaN(amount) || amount <= 0) {
      Alert.alert("Invalid amount", "Type how much, bigger than 0.");
      return;
    }

    try {
      await addUtangEntry(db, id, cleanDescription, amount, false); // typed by hand
      setDescription("");
      setAmountText("");
      await loadAll();
    } catch (error) {
      Alert.alert("Couldn't save", String(error));
    }
  }

  async function handlePayment() {
    const amount = parseFloat(paymentText);

    if (isNaN(amount) || amount <= 0) {
      Alert.alert("Invalid payment", "Type how much they paid, bigger than 0.");
      return;
    }
    if (amount > balance) {
      Alert.alert(
        "Too much",
        `They only owe ${formatPeso(balance)}. Give change instead of recording more.`
      );
      return;
    }

    try {
      const reference = referenceText.trim() === "" ? null : referenceText.trim();
      await addPayment(db, id, amount, payMethod, reference);
      setPaymentText("");
      setReferenceText("");
      setPayMethod("cash");
      await loadAll();
      if (amount === balance) {
        Alert.alert("Fully paid! 🎉", "This customer owes nothing now.");
      }
    } catch (error) {
      Alert.alert("Couldn't save the payment", String(error));
    }
  }

  // Show my GCash / Maya QR full screen, for the customer to scan
  async function showQr() {
    try {
      const file = await getSetting(db, payMethod === "maya" ? "qr_maya" : "qr_gcash");
      if (file === null) {
        Alert.alert(
          "No QR yet",
          "Add your QR picture first: More → GCash / Maya QR."
        );
        return;
      }
      setQrFile(file);
    } catch (error) {
      Alert.alert("Couldn't open the QR", String(error));
    }
  }

  // Tap a history row → ask first, then delete it
  function confirmDelete(item: HistoryItem) {
    const what = item.kind === "payment" ? "payment" : "utang";
    Alert.alert(
      `Delete this ${what}?`,
      `${formatPeso(item.amount)} on ${item.at.slice(0, 16)}. Only do this if it was a mistake.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => handleDelete(item) },
      ]
    );
  }

  async function handleDelete(item: HistoryItem) {
    try {
      await deleteHistoryItem(db, item.kind, item.id);
      await loadAll(); // the balance is worked out again from the new history
    } catch (error) {
      Alert.alert("Couldn't delete", String(error));
    }
  }

  // Send the customer a text with what they owe and their recent history
  async function handleShareStatement() {
    if (customer === null) {
      return;
    }

    // The newest 10 lines (history is already newest first).
    // .slice(0, 10) = items 0 to 9.
    const recent = history.slice(0, 10).map((item) => {
      // "2026-10-18 14:05:00" → "10-18" (month-day)
      const day = item.at.slice(5, 10);
      if (item.kind === "payment") {
        return `${day}  Payment  −${formatPeso(item.amount)}`;
      }
      const what = item.description !== "" ? item.description : "Utang";
      return `${day}  ${what}  ${formatPeso(item.amount)}`;
    });

    // "\n" = a new line inside the text
    const message =
      `Hi ${customer.name}! Your utang at the store:\n` +
      `Still owes: ${formatPeso(balance)}\n\n` +
      `Recent:\n${recent.join("\n")}\n\n` +
      `Salamat po!`;

    try {
      await Share.share({ message: message });
    } catch (error) {
      Alert.alert("Couldn't share", String(error));
    }
  }

  // Fills the payment box with the whole balance
  function fillFullPayment() {
    setPaymentText(balance.toFixed(2));
  }

  if (!loaded) {
    return null;
  }

  if (customer === null) {
    return (
      <View style={styles.screen}>
        <Text>Customer not found.</Text>
      </View>
    );
  }

  return (
    <KeyboardSafe style={styles.screen}>
      <Stack.Screen options={{ title: customer.name }} />

      <FlatList
        data={history}
        // Utang 3 and payment 3 are different rows, so the key needs the kind too
        keyExtractor={(item) => `${item.kind}-${item.id}`}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        // Everything above the history scrolls with it
        ListHeaderComponent={
          <View>
            {/* Balance card: purple while they owe, green when all paid */}
            <View style={[styles.balanceCard, balance > 0 ? null : styles.balanceCardPaid]}>
              <Text style={styles.balanceLabel}>{balance > 0 ? "Still owes" : "All paid"}</Text>
              <Text style={styles.balance}>{formatPeso(balance)}</Text>
              <Text style={styles.balanceSub}>
                took {formatPeso(totalTaken)} · paid {formatPeso(totalPaid)}
              </Text>
              {history.length > 0 ? (
                <Pressable style={styles.shareButton} onPress={handleShareStatement}>
                  <Ionicons name="share-social-outline" size={16} color={colors.white} />
                  <Text style={styles.shareButtonText}>Share statement</Text>
                </Pressable>
              ) : null}
            </View>

            <Card>
              <Text style={styles.cardTitle}>New utang</Text>
              {/* Pick the products: stock goes down and the total is worked out */}
              <Button
                title="Choose products"
                icon="cart-outline"
                color="purple"
                outline
                onPress={() => setPickerOpen(true)}
              />
              <Text style={styles.orText}>or type it in:</Text>
              <TextInput
                style={styles.input}
                placeholder="What did they take? (e.g. 2 eggs, 1 Coke)"
                placeholderTextColor={colors.textMuted}
                value={description}
                onChangeText={setDescription}
              />
              <View style={styles.inputRow}>
                <TextInput
                  style={[styles.input, styles.flex1]}
                  placeholder="₱ amount"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="decimal-pad"
                  value={amountText}
                  onChangeText={setAmountText}
                />
                <Button title="Add utang" icon="add" color="purple" style={styles.gapLeft} onPress={handleAddUtang} />
              </View>
            </Card>

            {/* Only show the payment part when they owe something */}
            {balance > 0 ? (
              <Card>
                <Text style={styles.cardTitle}>Payment</Text>
                {/* How are they paying? */}
                <View style={styles.methodRow}>
                  {PAYMENT_METHODS.map((m) => (
                    <Pressable
                      key={m.method}
                      style={[styles.methodChip, payMethod === m.method ? styles.methodChipOn : null]}
                      onPress={() => setPayMethod(m.method)}
                    >
                      <Text style={[styles.methodText, payMethod === m.method ? styles.methodTextOn : null]}>
                        {m.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                {/* GCash / Maya: show my QR, then write down their reference number */}
                {payMethod !== "cash" ? (
                  <View style={styles.qrRow}>
                    <Button title="Show QR" icon="qr-code-outline" color="blue" outline onPress={showQr} />
                    <TextInput
                      style={[styles.input, styles.flex1, styles.gapLeft]}
                      placeholder="Reference no."
                      placeholderTextColor={colors.textMuted}
                      keyboardType="number-pad"
                      value={referenceText}
                      onChangeText={setReferenceText}
                    />
                  </View>
                ) : null}
                <View style={styles.paymentRow}>
                  <TextInput
                    style={[styles.input, styles.flex1]}
                    placeholder="₱ paid"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="decimal-pad"
                    value={paymentText}
                    onChangeText={setPaymentText}
                  />
                  <Button title="Full" color="green" outline style={styles.gapLeft} onPress={fillFullPayment} />
                  <Button title="Paid" icon="cash-outline" color="green" style={styles.gapLeft} onPress={handlePayment} />
                </View>
              </Card>
            ) : null}

            <Text style={styles.sectionTitle}>History</Text>
            <Text style={styles.hint}>Tap a row to delete a mistake.</Text>
          </View>
        }
        ListEmptyComponent={<Text style={styles.empty}>No utang yet.</Text>}
        renderItem={({ item }) => {
          const isPayment = item.kind === "payment";
          let text = "Payment";
          if (!isPayment) {
            text = item.description !== "" ? item.description : "(no description)";
          }

          return (
            // Tap a row to delete it (asks first, and the PIN if one is set)
            <Pressable
              style={({ pressed }) => [styles.row, pressed ? styles.pressed : null]}
              onPress={() => askPin(() => confirmDelete(item))}
            >
              {/* Purple arrow up = they took something; green arrow down = they paid */}
              <View style={[styles.rowIcon, { backgroundColor: isPayment ? colors.greenBg : colors.purpleBg }]}>
                <Ionicons
                  name={isPayment ? "arrow-down" : "arrow-up"}
                  size={18}
                  color={isPayment ? colors.green : colors.purple}
                />
              </View>
              <View style={styles.flex1}>
                <Text style={[styles.description, isPayment ? { color: colors.green } : null]} numberOfLines={2}>
                  {text}
                </Text>
                {/* .slice(0, 16) = "2026-10-18 14:05" (no seconds) */}
                <Text style={styles.date}>{item.at.slice(0, 16)}</Text>
              </View>
              <Text style={[styles.amount, { color: isPayment ? colors.green : colors.text }]}>
                {isPayment ? "−" : ""}
                {formatPeso(item.amount)}
              </Text>
            </Pressable>
          );
        }}
      />
      {/* My QR, big, for the customer to scan */}
      <Modal visible={qrFile !== null} animationType="fade" onRequestClose={() => setQrFile(null)}>
        <View style={styles.qrScreen}>
          <Text style={styles.qrTitle}>Scan to pay · {payMethod === "maya" ? "Maya" : "GCash"}</Text>
          <Text style={styles.qrAmount}>
            {formatPeso(paymentText.trim() !== "" && !isNaN(parseFloat(paymentText)) ? parseFloat(paymentText) : balance)}
          </Text>
          {qrFile !== null ? (
            <Image source={{ uri: photoUri(qrFile) }} style={styles.qrImage} resizeMode="contain" />
          ) : null}
          <Text style={styles.qrHint}>After they pay, type the reference number from their receipt.</Text>
          <Button title="Done" color="green" size="big" style={styles.qrDone} onPress={() => setQrFile(null)} />
        </View>
      </Modal>

      <ProductPicker
        visible={pickerOpen}
        title={`What did ${customer.name} take?`}
        confirmLabel="Put on utang"
        onCancel={() => setPickerOpen(false)}
        onConfirm={handlePicked}
      />
      {pinModal}
    </KeyboardSafe>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
    },
    content: {
      padding: 16,
      paddingBottom: 40,
    },
    pressed: {
      opacity: 0.7,
    },
    balanceCard: {
      padding: 16,
      borderRadius: radius.large,
      backgroundColor: colors.purple,
      marginBottom: 12,
    },
    balanceCardPaid: {
      backgroundColor: colors.green,
    },
    balanceLabel: {
      fontSize: font(14),
      color: colors.white,
      opacity: 0.9,
    },
    balance: {
      fontSize: font(34),
      fontWeight: "bold",
      color: colors.white,
      marginTop: 2,
    },
    balanceSub: {
      fontSize: font(13),
      color: colors.white,
      opacity: 0.85,
    },
    shareButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      alignSelf: "flex-start", // only as wide as its content
      marginTop: 12,
      paddingVertical: 7,
      paddingHorizontal: 12,
      borderRadius: 999,
      backgroundColor: "rgba(255, 255, 255, 0.2)", // white, mostly see-through
    },
    shareButtonText: {
      color: colors.white,
      fontWeight: "bold",
    },
    methodRow: {
      flexDirection: "row",
      gap: 6,
      marginBottom: 8,
    },
    methodChip: {
      paddingVertical: 6,
      paddingHorizontal: 14,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
    },
    methodChipOn: {
      backgroundColor: colors.green,
      borderColor: colors.green,
    },
    methodText: {
      fontSize: font(13),
      fontWeight: "bold",
      color: colors.textSoft,
    },
    methodTextOn: {
      color: colors.white,
    },
    qrRow: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 8,
    },
    qrScreen: {
      flex: 1,
      padding: 20,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.card,
    },
    qrTitle: {
      fontSize: font(18),
      fontWeight: "bold",
      color: colors.text,
    },
    qrAmount: {
      fontSize: font(34),
      fontWeight: "bold",
      color: colors.green,
      marginVertical: 8,
    },
    qrImage: {
      width: "100%",
      height: 380,
    },
    qrHint: {
      fontSize: font(13),
      color: colors.textMuted,
      textAlign: "center",
      marginTop: 12,
    },
    qrDone: {
      alignSelf: "stretch",
      marginTop: 16,
    },
    orText: {
      fontSize: font(13),
      color: colors.textMuted,
      textAlign: "center",
      marginVertical: 8,
    },
    cardTitle: {
      fontSize: font(16),
      fontWeight: "bold",
      color: colors.text,
      marginBottom: 8,
    },
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.medium,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: font(16),
      color: colors.text,
      backgroundColor: colors.card,
    },
    inputRow: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 8,
    },
    paymentRow: {
      flexDirection: "row",
      alignItems: "center",
    },
    flex1: {
      flex: 1,
    },
    gapLeft: {
      marginLeft: 8,
    },
    sectionTitle: {
      fontSize: font(18),
      fontWeight: "bold",
      color: colors.text,
    },
    hint: {
      fontSize: font(13),
      color: colors.textMuted,
      marginBottom: 8,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      marginBottom: 8,
      ...cardShadow,
    },
    rowIcon: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
    },
    description: {
      fontSize: font(16),
      color: colors.text,
    },
    date: {
      fontSize: font(12),
      color: colors.textMuted,
    },
    amount: {
      fontSize: font(16),
      fontWeight: "bold",
    },
    empty: {
      fontSize: font(16),
      textAlign: "center",
      marginTop: 20,
      color: colors.textSoft,
    },
  });
}

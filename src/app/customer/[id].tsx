import { Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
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
  getUtangHistory,
  HistoryItem,
} from "@/db";
import { usePinGate } from "@/components/PinGate";
import { colors, formatPeso } from "@/theme";

// This file is the route "/customer/[id]": one customer's utang.
export default function CustomerScreen() {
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
      await addPayment(db, id, amount);
      setPaymentText("");
      await loadAll();
      if (amount === balance) {
        Alert.alert("Fully paid! 🎉", "This customer owes nothing now.");
      }
    } catch (error) {
      Alert.alert("Couldn't save the payment", String(error));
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
    <View style={styles.screen}>
      <Stack.Screen options={{ title: customer.name }} />

      <View style={styles.totalBox}>
        <Text style={styles.totalLabel}>Still owes</Text>
        <Text style={balance > 0 ? styles.total : styles.totalZero}>
          {formatPeso(balance)}
        </Text>
        <Text style={styles.totalDetail}>
          took {formatPeso(totalTaken)} · paid {formatPeso(totalPaid)}
        </Text>
        {history.length > 0 ? (
          <Pressable style={styles.shareButton} onPress={handleShareStatement}>
            <Text style={styles.shareButtonText}>Share statement</Text>
          </Pressable>
        ) : null}
      </View>

      <Text style={styles.label}>New utang</Text>
      <TextInput
        style={styles.input}
        placeholder="What did they take? (e.g. 2 eggs, 1 Coke)"
        value={description}
        onChangeText={setDescription}
      />
      <View style={styles.inputRow}>
        <TextInput
          style={[styles.input, styles.flexInput]}
          placeholder="₱ amount"
          keyboardType="decimal-pad"
          value={amountText}
          onChangeText={setAmountText}
        />
        <Pressable style={styles.utangButton} onPress={handleAddUtang}>
          <Text style={styles.buttonText}>Add utang</Text>
        </Pressable>
      </View>

      {/* Only show the payment part when they owe something */}
      {balance > 0 ? (
        <>
          <Text style={styles.label}>Payment</Text>
          <View style={styles.inputRow}>
            <TextInput
              style={[styles.input, styles.flexInput]}
              placeholder="₱ paid"
              keyboardType="decimal-pad"
              value={paymentText}
              onChangeText={setPaymentText}
            />
            <Pressable style={styles.fullButton} onPress={fillFullPayment}>
              <Text style={styles.fullButtonText}>Full</Text>
            </Pressable>
            <Pressable style={styles.payButton} onPress={handlePayment}>
              <Text style={styles.buttonText}>Paid</Text>
            </Pressable>
          </View>
        </>
      ) : null}

      <Text style={styles.label}>History (tap a row to delete a mistake)</Text>
      <FlatList
        data={history}
        // Utang 3 and payment 3 are different rows, so the key needs the kind too
        keyExtractor={(item) => `${item.kind}-${item.id}`}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Text style={styles.empty}>No utang yet.</Text>}
        renderItem={({ item }) => {
          const isPayment = item.kind === "payment";
          let text = "Payment";
          if (!isPayment) {
            text = item.description !== "" ? item.description : "(no description)";
          }

          return (
            // Tap a row to delete it (asks first)
            <Pressable style={styles.row} onPress={() => askPin(() => confirmDelete(item))}>
              <View style={styles.rowText}>
                <Text style={isPayment ? styles.paymentText : styles.description}>
                  {text}
                </Text>
                {/* .slice(0, 16) = "2026-10-18 14:05" (no seconds) */}
                <Text style={styles.date}>{item.at.slice(0, 16)}</Text>
              </View>
              <Text style={isPayment ? styles.paymentAmount : styles.amount}>
                {isPayment ? "−" : ""}{formatPeso(item.amount)}
              </Text>
            </Pressable>
          );
        }}
      />
      {pinModal}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 16,
  },
  totalBox: {
    padding: 12,
    borderRadius: 8,
    backgroundColor: colors.purpleBg,
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 14,
    color: colors.textSoft,
  },
  total: {
    fontSize: 32,
    fontWeight: "bold",
    color: colors.purple,
  },
  totalZero: {
    fontSize: 32,
    fontWeight: "bold",
    color: colors.green,
  },
  shareButton: {
    marginTop: 8,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.purple,
  },
  shareButtonText: {
    color: colors.purple,
    fontWeight: "bold",
  },
  totalDetail: {
    fontSize: 12,
    color: colors.textMuted,
  },
  label: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 16,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
  },
  flexInput: {
    flex: 1,
  },
  utangButton: {
    marginLeft: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: colors.purple,
  },
  fullButton: {
    marginLeft: 8,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.green,
  },
  fullButtonText: {
    color: colors.green,
    fontWeight: "bold",
    fontSize: 16,
  },
  payButton: {
    marginLeft: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: colors.green,
  },
  buttonText: {
    color: colors.white,
    fontWeight: "bold",
    fontSize: 16,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.dividerLight,
  },
  rowText: {
    flex: 1,
  },
  description: {
    fontSize: 16,
  },
  paymentText: {
    fontSize: 16,
    color: colors.green,
    fontWeight: "bold",
  },
  date: {
    fontSize: 12,
    color: colors.textMuted,
  },
  amount: {
    fontSize: 16,
    fontWeight: "bold",
  },
  paymentAmount: {
    fontSize: 16,
    fontWeight: "bold",
    color: colors.green,
  },
  empty: {
    fontSize: 16,
    textAlign: "center",
    marginTop: 20,
    color: colors.textSoft,
  },
});

import { Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  addUtangEntry,
  Customer,
  getCustomerById,
  getUtangEntries,
  UtangEntry,
} from "@/db";

// This file is the route "/customer/[id]": one customer's utang.
export default function CustomerScreen() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams<{ id: string }>();
  const id = parseInt(params.id, 10);

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [entries, setEntries] = useState<UtangEntry[]>([]);
  const [loaded, setLoaded] = useState(false);

  // The "new utang" boxes
  const [description, setDescription] = useState("");
  const [amountText, setAmountText] = useState("");

  async function loadAll() {
    try {
      const found = await getCustomerById(db, id);
      setCustomer(found);
      const list = await getUtangEntries(db, id);
      setEntries(list);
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

  async function handleAdd() {
    const cleanDescription = description.trim();
    const amount = parseFloat(amountText);

    if (isNaN(amount) || amount <= 0) {
      Alert.alert("Invalid amount", "Type how much, bigger than 0.");
      return;
    }

    try {
      await addUtangEntry(db, id, cleanDescription, amount);
      setDescription("");
      setAmountText("");
      await loadAll();
    } catch (error) {
      Alert.alert("Couldn't save", String(error));
    }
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

  // Add up everything taken (payments come in the next step)
  let totalTaken = 0;
  for (const entry of entries) {
    totalTaken = totalTaken + entry.amount;
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: customer.name }} />

      <View style={styles.totalBox}>
        <Text style={styles.totalLabel}>Total utang</Text>
        <Text style={styles.total}>₱{totalTaken.toFixed(2)}</Text>
      </View>

      <Text style={styles.label}>New utang</Text>
      <TextInput
        style={styles.input}
        placeholder="What did they take? (e.g. 2 eggs, 1 Coke)"
        value={description}
        onChangeText={setDescription}
      />
      <View style={styles.addRow}>
        <TextInput
          style={[styles.input, styles.amountInput]}
          placeholder="₱ amount"
          keyboardType="decimal-pad"
          value={amountText}
          onChangeText={setAmountText}
        />
        <Pressable style={styles.addButton} onPress={handleAdd}>
          <Text style={styles.buttonText}>Add utang</Text>
        </Pressable>
      </View>

      <Text style={styles.label}>History</Text>
      <FlatList
        data={entries}
        keyExtractor={(item) => item.id.toString()}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Text style={styles.empty}>No utang yet.</Text>}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.description}>
                {item.description !== "" ? item.description : "(no description)"}
              </Text>
              {/* .slice(0, 16) = "2026-10-18 14:05" (no seconds) */}
              <Text style={styles.date}>{item.createdAt.slice(0, 16)}</Text>
            </View>
            <Text style={styles.amount}>₱{item.amount.toFixed(2)}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 16,
  },
  totalBox: {
    padding: 16,
    borderRadius: 8,
    backgroundColor: "#f3e5f5", // light purple
    alignItems: "center",
    marginBottom: 8,
  },
  totalLabel: {
    fontSize: 14,
    color: "#555",
  },
  total: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#6a1b9a", // purple
  },
  label: {
    fontSize: 14,
    color: "#777",
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: "#999",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 16,
  },
  addRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
  },
  amountInput: {
    flex: 1,
  },
  addButton: {
    marginLeft: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: "#6a1b9a", // purple
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  rowText: {
    flex: 1,
  },
  description: {
    fontSize: 16,
  },
  date: {
    fontSize: 12,
    color: "#777",
  },
  amount: {
    fontSize: 16,
    fontWeight: "bold",
  },
  empty: {
    fontSize: 16,
    textAlign: "center",
    marginTop: 20,
    color: "#555",
  },
});

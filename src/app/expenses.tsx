import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

import { usePinGate } from "@/components/PinGate";
import { addExpense, deleteExpense, Expense, getExpenses } from "@/db";
import { colors, formatPeso } from "@/theme";

// This file is the route "/expenses": what the store spends (kuryente, transport...).
export default function ExpensesScreen() {
  const db = useSQLiteContext();
  // Owner PIN: askPin(action) asks for the PIN first, if one is set
  const { askPin, pinModal } = usePinGate();
  const [expenses, setExpenses] = useState<Expense[]>([]);

  // The "new expense" boxes
  const [description, setDescription] = useState("");
  const [amountText, setAmountText] = useState("");
  // On = paid with cash from the drawer (lowers Cash expected)
  const [fromDrawer, setFromDrawer] = useState(true);

  async function loadExpenses() {
    try {
      const loaded = await getExpenses(db);
      setExpenses(loaded);
    } catch (error) {
      console.log("Couldn't load expenses:", error);
    }
  }

  useFocusEffect(
    useCallback(() => {
      loadExpenses();
    }, [])
  );

  async function handleAdd() {
    const cleanDescription = description.trim();
    const amount = parseFloat(amountText);

    if (cleanDescription === "") {
      Alert.alert("Missing description", "What was it for? (e.g. kuryente, transport)");
      return;
    }
    if (isNaN(amount) || amount <= 0) {
      Alert.alert("Invalid amount", "Type how much, bigger than 0.");
      return;
    }

    try {
      await addExpense(db, cleanDescription, amount, fromDrawer);
      setDescription("");
      setAmountText("");
      setFromDrawer(true);
      await loadExpenses();
    } catch (error) {
      Alert.alert("Couldn't save", String(error));
    }
  }

  // Tap a row → ask first, then delete it (for typos)
  function confirmDelete(expense: Expense) {
    Alert.alert(
      "Delete this expense?",
      `${expense.description} · ${formatPeso(expense.amount)}`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteExpense(db, expense.id);
              await loadExpenses();
            } catch (error) {
              Alert.alert("Couldn't delete", String(error));
            }
          },
        },
      ]
    );
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.label}>New expense</Text>
      <TextInput
        style={styles.input}
        placeholder="What for? (kuryente, transport, plastic...)"
        value={description}
        onChangeText={setDescription}
      />
      <View style={styles.row}>
        <TextInput
          style={[styles.input, styles.amountInput]}
          placeholder="₱ amount"
          keyboardType="decimal-pad"
          value={amountText}
          onChangeText={setAmountText}
        />
        <Pressable style={styles.addButton} onPress={handleAdd}>
          <Text style={styles.buttonText}>Add</Text>
        </Pressable>
      </View>
      <View style={styles.switchRow}>
        <Text style={styles.switchText}>
          Paid from the drawer{"\n"}
          <Text style={styles.hint}>Off if you paid with your own money (not drawer cash)</Text>
        </Text>
        <Switch value={fromDrawer} onValueChange={setFromDrawer} />
      </View>

      <Text style={styles.label}>Recent (tap a row to delete a mistake)</Text>
      <FlatList
        data={expenses}
        keyExtractor={(item) => item.id.toString()}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Text style={styles.empty}>No expenses yet.</Text>}
        renderItem={({ item }) => (
          <Pressable style={styles.listRow} onPress={() => askPin(() => confirmDelete(item))}>
            <View style={styles.listText}>
              <Text style={styles.description}>{item.description}</Text>
              <Text style={styles.date}>
                {item.spentAt.slice(0, 16)}
                {item.fromDrawer ? " · from drawer" : " · own money"}
              </Text>
            </View>
            <Text style={styles.amount}>−{formatPeso(item.amount)}</Text>
          </Pressable>
        )}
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
  label: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 8,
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
  row: {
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
    paddingHorizontal: 18,
    borderRadius: 8,
    backgroundColor: colors.darkRed,
  },
  buttonText: {
    color: colors.white,
    fontWeight: "bold",
    fontSize: 16,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
  },
  switchText: {
    flex: 1,
    fontSize: 15,
  },
  hint: {
    fontSize: 12,
    color: colors.textMuted,
  },
  listRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.dividerLight,
  },
  listText: {
    flex: 1,
  },
  description: {
    fontSize: 16,
  },
  date: {
    fontSize: 12,
    color: colors.textMuted,
  },
  amount: {
    fontSize: 16,
    fontWeight: "bold",
    color: colors.darkRed,
  },
  empty: {
    fontSize: 16,
    textAlign: "center",
    marginTop: 20,
    color: colors.textSoft,
  },
});

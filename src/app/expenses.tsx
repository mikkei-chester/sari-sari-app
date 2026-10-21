import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useTranslation } from "react-i18next";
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

import EmptyState from "@/components/EmptyState";
import Button from "@/components/Button";
import Card from "@/components/Card";
import KeyboardSafe from "@/components/KeyboardSafe";
import { usePinGate } from "@/components/PinGate";
import { addExpense, deleteExpense, Expense, getExpenses } from "@/db";
import { cardShadow, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// This file is the route "/expenses": what the store spends (kuryente, transport...).
export default function ExpensesScreen() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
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
    <KeyboardSafe style={styles.screen}>
      <Card>
        <Text style={styles.cardTitle}>New expense</Text>
        <TextInput
          style={styles.input}
          placeholder="What for? (kuryente, transport, plastic...)"
          placeholderTextColor={colors.textMuted}
          value={description}
          onChangeText={setDescription}
        />
        <View style={styles.row}>
          <TextInput
            style={[styles.input, styles.amountInput]}
            placeholder="₱ amount"
            placeholderTextColor={colors.textMuted}
            keyboardType="decimal-pad"
            value={amountText}
            onChangeText={setAmountText}
          />
          <Button title="Add" icon="add" color="red" style={styles.gapLeft} onPress={handleAdd} />
        </View>
        <View style={styles.switchRow}>
          <Text style={styles.switchText}>
            Paid from the drawer{"\n"}
            <Text style={styles.hint}>Off if you paid with your own money (not drawer cash)</Text>
          </Text>
          <Switch
            value={fromDrawer}
            onValueChange={setFromDrawer}
            trackColor={{ true: colors.green, false: colors.disabled }}
            thumbColor={colors.white}
          />
        </View>
      </Card>

      <Text style={styles.sectionTitle}>Recent</Text>
      <Text style={styles.hint}>Tap a row to delete a mistake.</Text>
      <FlatList
        data={expenses}
        keyExtractor={(item) => item.id.toString()}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<EmptyState icon="receipt-outline" title={t("empty.expensesTitle")} message={t("empty.expensesMessage")} />}
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [styles.listRow, pressed ? styles.pressed : null]}
            onPress={() => askPin(() => confirmDelete(item))}
          >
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
    </KeyboardSafe>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      padding: 16,
    },
    label: {
      fontSize: font(14),
      color: colors.textMuted,
      marginTop: 8,
      marginBottom: 6,
    },
    input: {
      color: colors.text,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.medium,
      paddingHorizontal: 10,
      paddingVertical: 10,
      fontSize: font(16),
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 8,
    },
    amountInput: {
      flex: 1,
    },
    switchRow: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 8,
    },
    switchText: {
      color: colors.text, // dark mode: never the default black
      flex: 1,
      fontSize: font(15),
    },
    hint: {
      fontSize: font(12),
      color: colors.textMuted,
    },
    listRow: {
      flexDirection: "row",
      alignItems: "center",
      padding: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      marginBottom: 8,
      ...cardShadow,
    },
    pressed: {
      opacity: 0.7,
    },
    cardTitle: {
      fontSize: font(16),
      fontWeight: "bold",
      color: colors.text,
      marginBottom: 8,
    },
    sectionTitle: {
      fontSize: font(18),
      fontWeight: "bold",
      color: colors.text,
    },
    gapLeft: {
      marginLeft: 8,
    },
    listText: {
      flex: 1,
    },
    description: {
      color: colors.text, // dark mode: never the default black
      fontSize: font(16),
    },
    date: {
      fontSize: font(12),
      color: colors.textMuted,
    },
    amount: {
      fontSize: font(16),
      fontWeight: "bold",
      color: colors.darkRed,
    },
  });
}

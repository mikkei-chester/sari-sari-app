import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useTranslation } from "react-i18next";
import { useCallback, useState } from "react";
import { FlatList, Pressable, StyleSheet, Switch, Text, TextInput, View } from "react-native";

import EmptyState from "@/components/EmptyState";
import Button from "@/components/Button";
import Card from "@/components/Card";
import KeyboardSafe from "@/components/KeyboardSafe";
import { usePinGate } from "@/components/PinGate";
import Shake from "@/components/Shake";
import { addExpense, deleteWithUndo, Expense, getExpenses, putBack } from "@/db";
import { cardShadow, fonts, formatPeso, parsePeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { sarryAlert } from "@/dialog";
import { showUndo } from "@/undo";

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
  // No description / a wrong amount: the box shakes and says why (no popup)
  const [descBad, setDescBad] = useState<{ message: string; count: number } | null>(null);
  const [amountBad, setAmountBad] = useState<{ message: string; count: number } | null>(null);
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
    const amount = parsePeso(amountText);

    if (cleanDescription === "") {
      setDescBad((before) => ({ message: t("expenses.missingDescriptionMessage"), count: before === null ? 1 : before.count + 1 }));
      return;
    }
    if (isNaN(amount) || amount <= 0) {
      setAmountBad((before) => ({ message: t("expenses.invalidAmountMessage"), count: before === null ? 1 : before.count + 1 }));
      return;
    }

    try {
      await addExpense(db, cleanDescription, amount, fromDrawer);
      setDescription("");
      setAmountText("");
      setFromDrawer(true);
      await loadExpenses();
    } catch (error) {
      sarryAlert(t("common.couldntSave"), String(error));
    }
  }

  // Tap a row → (PIN) → deleted at once (for typos); the toast's UNDO puts it back
  async function deleteIt(expense: Expense) {
    try {
      const saved = await deleteWithUndo(db, "expenses", expense.id);
      await loadExpenses();
      if (saved !== null) {
        showUndo(t("expenses.deleted", { description: expense.description, amount: formatPeso(expense.amount) }), async () => {
          await putBack(db, saved);
          await loadExpenses();
        });
      }
    } catch (error) {
      sarryAlert(t("common.couldntDelete"), String(error));
    }
  }

  return (
    <KeyboardSafe style={styles.screen}>
      <Card>
        <Text style={styles.cardTitle}>{t("expensesScreen.new")}</Text>
        <Shake trigger={descBad !== null ? descBad.count : 0}>
          <TextInput
            style={[styles.input, descBad !== null ? { borderColor: colors.red } : null]}
            placeholder={t("expensesScreen.whatFor")}
            placeholderTextColor={colors.textMuted}
            value={description}
            onChangeText={(text) => {
              setDescription(text);
              setDescBad(null);
            }}
          />
        </Shake>
        {descBad !== null ? <Text style={styles.badText}>{descBad.message}</Text> : null}
        <View style={styles.row}>
          <Shake trigger={amountBad !== null ? amountBad.count : 0} style={styles.amountInput}>
            <TextInput
              style={[styles.input, amountBad !== null ? { borderColor: colors.red } : null]}
              placeholder={t("expensesScreen.amount")}
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
              value={amountText}
              onChangeText={(text) => {
                setAmountText(text);
                setAmountBad(null);
              }}
            />
          </Shake>
          <Button title={t("expensesScreen.add")} mIcon="add" color="red" style={styles.gapLeft} onPress={handleAdd} />
        </View>
        {amountBad !== null ? <Text style={styles.badText}>{amountBad.message}</Text> : null}
        <View style={styles.switchRow}>
          <Text style={styles.switchText}>
            {t("expensesScreen.fromDrawer")}{"\n"}
            <Text style={styles.hint}>{t("expensesScreen.fromDrawerHint")}</Text>
          </Text>
          <Switch
            value={fromDrawer}
            onValueChange={setFromDrawer}
            trackColor={{ true: colors.green, false: colors.disabled }}
            thumbColor={colors.white}
          />
        </View>
      </Card>

      <Text style={styles.sectionTitle}>{t("expensesScreen.recent")}</Text>
      <Text style={styles.hint}>{t("expensesScreen.tapDelete")}</Text>
      <FlatList
        data={expenses}
        keyExtractor={(item) => item.id.toString()}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<EmptyState mascot="cash" icon="receipt-outline" title={t("empty.expensesTitle")} message={t("empty.expensesMessage")} />}
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [styles.listRow, pressed ? styles.pressed : null]}
            onPress={() => askPin(() => deleteIt(item))}
            accessibilityRole="button"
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
    // The reason under a wrong box, in red
    badText: {
      marginTop: 4,
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.red,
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
      fontFamily: fonts.label,
      color: colors.text,
      marginBottom: 8,
    },
    sectionTitle: {
      fontSize: font(18),
      fontFamily: fonts.label,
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
      fontFamily: fonts.money,
      color: colors.darkRed,
    },
  });
}

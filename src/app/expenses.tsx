import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useTranslation } from "react-i18next";
import { useCallback, useMemo, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import Animated from "react-native-reanimated";

import EmptyState from "@/components/EmptyState";
import Button from "@/components/Button";
import KeyboardSafe from "@/components/KeyboardSafe";
import Money from "@/components/Money";
import { usePinGate } from "@/components/PinGate";
import Shake from "@/components/Shake";
import { addExpense, deleteWithUndo, Expense, getExpenses, putBack } from "@/db";
import { cardShadow, fonts, formatPeso, parsePeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { sarryAlert } from "@/dialog";
import { showUndo } from "@/undo";
import { listFade, stackIn } from "@/motion";
import { useRemembered } from "@/peek";

// The quick reasons shown as chips. Each one is [translation key, what gets typed in the box].
// The typed words stay the same in every language (they are store words).
const CHIPS = [
  { key: "expensesScreen.chipKuryente" as const, word: "Kuryente" },
  { key: "expensesScreen.chipTubig" as const, word: "Tubig" },
  { key: "expensesScreen.chipYelo" as const, word: "Yelo" },
  { key: "expensesScreen.chipGas" as const, word: "Gas" },
  { key: "expensesScreen.chipTransport" as const, word: "Transport" },
  { key: "expensesScreen.chipPlastik" as const, word: "Plastik" },
  { key: "expensesScreen.chipLoad" as const, word: "Load" },
];

// One item of the list: either a day title ("Today") or an expense row.
type ListItem = { kind: "day"; id: string; label: string } | { kind: "expense"; id: string; expense: Expense };

// A Date turned into "2026-11-06" (local time), the same shape as the start of spentAt.
function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return date.getFullYear() + "-" + month + "-" + day;
}

// "2026-11-06 14:05:00" → "2:05 PM"
function niceTime(spentAt: string): string {
  const hour24 = parseInt(spentAt.slice(11, 13), 10);
  const minutes = spentAt.slice(14, 16);
  if (isNaN(hour24)) {
    return "";
  }
  const suffix = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return hour12 + ":" + minutes + " " + suffix;
}

// This file is the route "/expenses": what the store spends (kuryente, transport...).
export default function ExpensesScreen() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  // Owner PIN: askPin(action) asks for the PIN first, if one is set
  const { askPin, pinModal } = usePinGate();
  // The expenses as last seen, so the page never slides in empty (null =
  // first open since the app started, still reading)
  const memory = useRemembered<Expense[]>("expenses");
  const expenses = memory.data ?? []; // ?? = "if null, use this instead"
  const loaded = memory.data !== null;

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
      memory.remember(await getExpenses(db));
    } catch (error) {
      console.log("Couldn't load expenses:", error);
      memory.remember([]); // show the screen anyway
    }
  }

  useFocusEffect(
    useCallback(() => {
      loadExpenses();
    }, [])
  );

  // Totals for the hero card, worked out from the list we already loaded
  const totals = useMemo(() => {
    const now = new Date();
    const todayKey = dayKey(now);
    const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
    const weekKey = dayKey(weekStart);
    let today = 0;
    let week = 0;
    for (const expense of expenses) {
      const day = expense.spentAt.slice(0, 10);
      if (day === todayKey) {
        today += expense.amount;
      }
      if (day >= weekKey) {
        week += expense.amount;
      }
    }
    return { today, week };
  }, [expenses]);

  // The list with a day title before each new day
  const items = useMemo(() => {
    const now = new Date();
    const todayKey = dayKey(now);
    const yesterdayKey = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
    const result: ListItem[] = [];
    let lastDay = "";
    for (const expense of expenses) {
      const day = expense.spentAt.slice(0, 10);
      if (day !== lastDay) {
        let label = "";
        if (day === todayKey) {
          label = t("expensesScreen.today");
        } else if (day === yesterdayKey) {
          label = t("expensesScreen.yesterday");
        } else {
          const year = parseInt(day.slice(0, 4), 10);
          const month = parseInt(day.slice(5, 7), 10);
          const date = parseInt(day.slice(8, 10), 10);
          label = new Date(year, month - 1, date).toLocaleDateString("en-PH", { month: "short", day: "numeric" });
        }
        result.push({ kind: "day", id: "day-" + day, label });
        lastDay = day;
      }
      result.push({ kind: "expense", id: "e-" + expense.id, expense });
    }
    return result;
  }, [expenses, t]);

  // true while a save is running. A ref (not state): it changes AT ONCE,
  // so a fast second tap already sees it. State would only change on the
  // next redraw, and both taps would save the same expense.
  const savingRef = useRef(false);

  async function handleAdd() {
    if (savingRef.current) {
      return; // the first tap is still saving
    }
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

    savingRef.current = true;
    try {
      await addExpense(db, cleanDescription, amount, fromDrawer);
      setDescription("");
      setAmountText("");
      setFromDrawer(true);
      await loadExpenses();
    } catch (error) {
      sarryAlert(t("common.couldntSave"), String(error));
    }
    savingRef.current = false;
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

  // Tapping a chip types its word in the box (tap it again to clear it)
  function pickChip(word: string) {
    setDescription(description === word ? "" : word);
    setDescBad(null);
  }

  // Everything above the list: the total, then the new-expense form
  const header = (
    <View>
      <View style={styles.hero}>
        <Text style={styles.heroLabel}>{t("expensesScreen.spentToday")}</Text>
        <Money value={totals.today} size={32} color={colors.darkRed} countUp smallCents rememberAs="expenses-today" />
        <Text style={styles.heroSub}>{t("expensesScreen.thisWeek", { amount: formatPeso(totals.week) })}</Text>
      </View>

      <View style={styles.formCard}>
        <Text style={styles.cardTitle}>{t("expensesScreen.new")}</Text>
        <Text style={styles.hint}>{t("expensesScreen.quickPick")}</Text>
        <View style={styles.chipRow}>
          {CHIPS.map((chip) => {
            const picked = description === chip.word;
            return (
              <Pressable
                key={chip.word}
                onPress={() => pickChip(chip.word)}
                style={({ pressed }) => [styles.chip, picked ? styles.chipPicked : null, pressed ? styles.pressed : null]}
                accessibilityRole="button"
                accessibilityState={{ selected: picked }}
              >
                <Text style={[styles.chipText, picked ? styles.chipTextPicked : null]}>{t(chip.key)}</Text>
              </Pressable>
            );
          })}
        </View>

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
          <Button title={t("expensesScreen.add")} mIcon="add" color="blue" style={styles.gapLeft} onPress={handleAdd} />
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
      </View>

      <Text style={styles.sectionTitle}>{t("expensesScreen.recent")}</Text>
      <Text style={styles.hint}>{t("expensesScreen.tapDelete")}</Text>
    </View>
  );

  return (
    <KeyboardSafe style={styles.screen}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        // Nothing until the first read is done (a moment, first open only),
        // then the top block rises in and the rows follow (stack in)
        ListHeaderComponent={loaded ? <Animated.View entering={stackIn(0)}>{header}</Animated.View> : null}
        ListEmptyComponent={
          loaded ? (
            <EmptyState mascot="cash" icon="receipt-outline" title={t("empty.expensesTitle")} message={t("empty.expensesMessage")} />
          ) : null
        }
        contentContainerStyle={styles.listContent}
        renderItem={({ item, index }) => {
          if (item.kind === "day") {
            return (
              <Animated.View entering={listFade(index + 1)}>
                <Text style={styles.dayTitle}>{item.label}</Text>
              </Animated.View>
            );
          }
          const expense = item.expense;
          const source = expense.fromDrawer ? t("expensesScreen.fromDrawerShort") : t("expensesScreen.ownMoneyShort");
          return (
            <Animated.View entering={listFade(index + 1)}>
            <Pressable
              style={({ pressed }) => [styles.listRow, pressed ? styles.pressed : null]}
              onPress={() => askPin(() => deleteIt(expense))}
              accessibilityRole="button"
            >
              <View style={styles.listText}>
                <Text style={styles.description}>{expense.description}</Text>
                <Text style={styles.date}>{t("expensesScreen.rowMeta", { time: niceTime(expense.spentAt), source })}</Text>
              </View>
              <Text style={styles.amount}>−{formatPeso(expense.amount)}</Text>
            </Pressable>
            </Animated.View>
          );
        }}
      />
      {pinModal}
    </KeyboardSafe>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      paddingHorizontal: 16,
      paddingTop: 12,
    },
    listContent: {
      paddingBottom: 24,
    },
    // The total at the top: a soft red card (money going out)
    hero: {
      backgroundColor: colors.redBg,
      borderRadius: radius.large,
      padding: 16,
      marginBottom: 12,
    },
    heroLabel: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    heroSub: {
      marginTop: 2,
      fontSize: font(13),
      color: colors.textSoft,
    },
    formCard: {
      backgroundColor: colors.card,
      borderRadius: radius.large,
      padding: 14,
      marginBottom: 16,
      ...cardShadow,
    },
    // The reason under a wrong box, in red
    badText: {
      marginTop: 4,
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.red,
    },
    chipRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginTop: 8,
      marginBottom: 10,
    },
    chip: {
      minHeight: 40,
      justifyContent: "center",
      paddingHorizontal: 14,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
    },
    chipPicked: {
      backgroundColor: colors.greenBg,
      borderColor: colors.green,
    },
    chipText: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
    },
    chipTextPicked: {
      color: colors.green,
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
      marginTop: 10,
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
    // A day title like "Today" above its rows
    dayTitle: {
      marginTop: 12,
      marginBottom: 6,
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textSoft,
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

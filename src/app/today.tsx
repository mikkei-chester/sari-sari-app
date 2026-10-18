import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  DrawerCount,
  getLastStartingChange,
  getSalesByProduct,
  getSalesTotals,
  getTodayDrawerCount,
  ProductSales,
  saveDrawerCount,
  SalesTotals,
} from "@/db";
import { colors, formatPeso } from "@/theme";

// This file is the route "/today": the sales report (today or the last 7 days).
export default function TodayScreen() {
  const db = useSQLiteContext();
  // 1 = today, 7 = the last 7 days (today included)
  const [days, setDays] = useState(1);
  const [totals, setTotals] = useState<SalesTotals | null>(null);
  const [byProduct, setByProduct] = useState<ProductSales[]>([]);
  // Close the day: today's last closing count (null = not closed yet),
  // whether the form is open, and what's typed in it
  const [closing, setClosing] = useState<DrawerCount | null>(null);
  const [closeOpen, setCloseOpen] = useState(false);
  const [startText, setStartText] = useState("");
  const [drawerText, setDrawerText] = useState("");

  async function loadReport() {
    try {
      const loadedTotals = await getSalesTotals(db, days);
      setTotals(loadedTotals);
      const loadedByProduct = await getSalesByProduct(db, days);
      setByProduct(loadedByProduct);
      const loadedClosing = await getTodayDrawerCount(db);
      setClosing(loadedClosing);
    } catch (error) {
      console.log("Couldn't load the report:", error);
    }
  }

  // [days] = also reload when the Today / 7 days switch changes
  useFocusEffect(
    useCallback(() => {
      loadReport();
    }, [days])
  );

  if (totals === null) {
    return null; // still loading
  }

  // Today's date in words, e.g. "Sunday, October 18"
  const todayText = new Date().toLocaleDateString("en-PH", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const isToday = days === 1;

  async function openClose() {
    // Fill the starting change in with last time's (usually the same every day)
    const lastStart = await getLastStartingChange(db);
    setStartText(lastStart !== null ? String(lastStart) : "");
    setDrawerText("");
    setCloseOpen(true);
  }

  async function handleSaveClose() {
    if (totals === null) {
      return;
    }
    const startingChange = startText.trim() === "" ? 0 : parseFloat(startText);
    const counted = parseFloat(drawerText);
    if (isNaN(startingChange) || startingChange < 0) {
      Alert.alert("Invalid starting change", "Type 0 or more (or leave it empty for 0).");
      return;
    }
    if (isNaN(counted) || counted < 0) {
      Alert.alert("Invalid amount", "Type how much cash is in the drawer now.");
      return;
    }

    try {
      const difference = await saveDrawerCount(db, totals.cashExpected, startingChange, counted);
      setCloseOpen(false);
      await loadReport();
      if (difference < 0) {
        Alert.alert("Day closed", `${formatPeso((-difference))} SHORT. Check for unrecorded sales or utang.`);
      } else if (difference > 0) {
        Alert.alert("Day closed", `${formatPeso(difference)} over. Maybe a sale or payment wasn't recorded.`);
      } else {
        Alert.alert("Day closed", "The drawer matches exactly. 👍");
      }
    } catch (error) {
      Alert.alert("Couldn't save", String(error));
    }
  }

  // The result line, e.g. "Closed 20:05 · ₱15.00 short"
  let closingText = "";
  if (closing !== null) {
    let result = "matches";
    if (closing.difference < 0) {
      result = `${formatPeso((-closing.difference))} short`;
    } else if (closing.difference > 0) {
      result = `${formatPeso(closing.difference)} over`;
    }
    // characters 11–15 of "2026-10-18 20:05:00" = "20:05"
    closingText = `Closed ${closing.countedAt.slice(11, 16)} · ${result}`;
  }

  return (
    <View style={styles.screen}>
      {/* Two buttons that work like a switch: the chosen one is filled in */}
      <View style={styles.switchRow}>
        <Pressable
          style={isToday ? styles.switchOn : styles.switchOff}
          onPress={() => setDays(1)}
        >
          <Text style={isToday ? styles.switchOnText : styles.switchOffText}>Today</Text>
        </Pressable>
        <Pressable
          style={isToday ? styles.switchOff : styles.switchOn}
          onPress={() => setDays(7)}
        >
          <Text style={isToday ? styles.switchOffText : styles.switchOnText}>7 days</Text>
        </Pressable>
      </View>

      <Text style={styles.date}>
        {isToday ? todayText : `Last 7 days, up to ${todayText}`}
      </Text>

      <View style={styles.totalBox}>
        <Text style={styles.totalLabel}>{isToday ? "Sales today" : "Sales, last 7 days"}</Text>
        <Text style={styles.total}>{formatPeso(totals.pesos)}</Text>
        <Text style={styles.totalDetail}>
          {totals.items} items · {totals.sales} sales
        </Text>
      </View>

      {/* Profit (tubo) = (price − cost) × quantity, only where the cost is known */}
      <View style={styles.profitBox}>
        <Text style={styles.profitLabel}>Profit (tubo)</Text>
        <Text style={styles.profit}>{formatPeso(totals.profit)}</Text>
        {totals.pesosWithoutCost > 0 ? (
          <Text style={styles.profitHint}>
            {formatPeso(totals.pesosWithoutCost)} of sales have no cost entered, so they're
            not in this profit. Add costs in Edit product.
          </Text>
        ) : null}
        {/* Net profit = profit − expenses (rent-like costs of running the store) */}
        <Text style={styles.netProfit}>
          − expenses {formatPeso(totals.expenses)} = net {formatPeso(totals.netProfit)}
        </Text>
        <Pressable onPress={() => router.push("/expenses")}>
          <Text style={styles.expensesLink}>Expenses ›</Text>
        </Pressable>
      </View>

      {/* Cash expected = what should be in the drawer from today's business */}
      <View style={styles.cashBox}>
        <Text style={styles.cashLabel}>
          {isToday ? "Cash expected in the drawer" : "Cash taken in, last 7 days"}
        </Text>
        <Text style={styles.cash}>{formatPeso(totals.cashExpected)}</Text>
        <Text style={styles.cashDetail}>
          sales {formatPeso(totals.pesos)} − on utang {formatPeso(totals.putOnUtang)} + utang
          paid {formatPeso(totals.paymentsReceived)} − expenses from drawer ₱
          {totals.expensesFromDrawer.toFixed(2)}
        </Text>
        {isToday ? (
          <Text style={styles.cashHint}>Not counting the drawer's starting change.</Text>
        ) : null}
      </View>

      {/* Close the day: only on the Today view */}
      {isToday ? (
        <View style={styles.closeRow}>
          {closing !== null ? (
            <Text style={closing.difference < 0 ? styles.closeShort : styles.closeOk}>
              {closingText}
            </Text>
          ) : (
            <Text style={styles.closeHint}>Not closed yet today</Text>
          )}
          <Pressable style={styles.closeButton} onPress={openClose}>
            <Text style={styles.closeButtonText}>
              {closing !== null ? "Close again" : "Close the day"}
            </Text>
          </Pressable>
        </View>
      ) : null}
      {isToday ? (
        <Pressable onPress={() => router.push("/closings")}>
          <Text style={styles.historyLink}>Closing history ›</Text>
        </Pressable>
      ) : null}

      <Text style={styles.label}>Best-sellers {isToday ? "today" : "in the last 7 days"}</Text>
      <FlatList
        data={byProduct}
        keyExtractor={(item) => item.productId.toString()}
        ListEmptyComponent={<Text style={styles.empty}>Nothing sold yet.</Text>}
        renderItem={({ item, index }) => (
          <View style={styles.row}>
            {/* index = the row's position (0, 1, 2...), so +1 gives the rank */}
            <Text style={styles.rank}>{index + 1}.</Text>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.quantity}>×{item.quantity}</Text>
            <Text style={styles.pesos}>{formatPeso(item.pesos)}</Text>
          </View>
        )}
      />

      {/* The closing form pops up over the report */}
      <Modal
        visible={closeOpen}
        animationType="slide"
        onRequestClose={() => setCloseOpen(false)}
      >
        <View style={styles.modal}>
          <Text style={styles.modalTitle}>Close the day</Text>
          <Text style={styles.modalText}>
            Cash expected from today: {formatPeso(totals.cashExpected)}
          </Text>

          <Text style={styles.label}>Starting change (put in this morning)</Text>
          <TextInput
            style={styles.input}
            placeholder="₱ 0"
            keyboardType="decimal-pad"
            value={startText}
            onChangeText={setStartText}
          />

          <Text style={styles.label}>Cash in the drawer now (count it all)</Text>
          <TextInput
            style={styles.input}
            placeholder="₱"
            keyboardType="decimal-pad"
            autoFocus
            value={drawerText}
            onChangeText={setDrawerText}
          />

          <Pressable style={styles.saveButton} onPress={handleSaveClose}>
            <Text style={styles.closeButtonText}>Save</Text>
          </Pressable>
          <Pressable style={styles.cancelButton} onPress={() => setCloseOpen(false)}>
            <Text style={styles.closeButtonText}>Cancel</Text>
          </Pressable>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 16,
  },
  switchRow: {
    flexDirection: "row",
    marginBottom: 10,
  },
  switchOn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    backgroundColor: colors.green,
    borderWidth: 1,
    borderColor: colors.green,
  },
  switchOff: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.green,
  },
  switchOnText: {
    color: colors.white,
    fontWeight: "bold",
  },
  switchOffText: {
    color: colors.green,
    fontWeight: "bold",
  },
  date: {
    fontSize: 16,
    color: colors.textSoft,
    marginBottom: 8,
  },
  totalBox: {
    padding: 16,
    borderRadius: 8,
    backgroundColor: colors.greenBg,
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 14,
    color: colors.textSoft,
  },
  total: {
    fontSize: 36,
    fontWeight: "bold",
    color: colors.green,
  },
  totalDetail: {
    fontSize: 14,
    color: colors.textSoft,
  },
  profitBox: {
    padding: 12,
    marginTop: 8,
    borderRadius: 8,
    backgroundColor: colors.blueBg,
    alignItems: "center",
  },
  profitLabel: {
    fontSize: 14,
    color: colors.textSoft,
  },
  profit: {
    fontSize: 26,
    fontWeight: "bold",
    color: colors.blue,
  },
  netProfit: {
    fontSize: 14,
    fontWeight: "bold",
    color: colors.text,
    marginTop: 4,
  },
  expensesLink: {
    fontSize: 14,
    color: colors.darkRed,
    marginTop: 4,
  },
  profitHint: {
    fontSize: 11,
    color: colors.textMuted,
    textAlign: "center",
  },
  cashBox: {
    padding: 12,
    marginTop: 8,
    borderRadius: 8,
    backgroundColor: colors.yellowBg,
    alignItems: "center",
  },
  cashLabel: {
    fontSize: 14,
    color: colors.textSoft,
  },
  cash: {
    fontSize: 26,
    fontWeight: "bold",
    color: colors.orange,
  },
  cashDetail: {
    fontSize: 12,
    color: colors.textSoft,
    textAlign: "center",
  },
  cashHint: {
    fontSize: 11,
    color: colors.border,
    marginTop: 2,
  },
  historyLink: {
    fontSize: 14,
    color: colors.orange,
    marginTop: 4,
  },
  closeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
  },
  closeHint: {
    flex: 1,
    fontSize: 14,
    color: colors.textMuted,
  },
  closeOk: {
    flex: 1,
    fontSize: 14,
    fontWeight: "bold",
    color: colors.green,
  },
  closeShort: {
    flex: 1,
    fontSize: 14,
    fontWeight: "bold",
    color: colors.red,
  },
  closeButton: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: colors.orange,
  },
  closeButtonText: {
    color: colors.white,
    fontWeight: "bold",
    fontSize: 16,
  },
  modal: {
    flex: 1,
    padding: 16,
    paddingTop: 48,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "bold",
  },
  modalText: {
    fontSize: 16,
    color: colors.textSoft,
    marginTop: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 16,
  },
  saveButton: {
    marginTop: 24,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: colors.orange,
    alignItems: "center",
  },
  cancelButton: {
    marginTop: 8,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: colors.textMuted,
    alignItems: "center",
  },
  label: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 16,
    marginBottom: 6,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.dividerLight,
  },
  rank: {
    width: 28,
    color: colors.textMuted,
  },
  name: {
    flex: 1,
    fontSize: 16,
  },
  quantity: {
    width: 48,
    textAlign: "right",
    color: colors.textSoft,
  },
  pesos: {
    width: 90,
    textAlign: "right",
    fontWeight: "bold",
  },
  empty: {
    fontSize: 16,
    textAlign: "center",
    marginTop: 20,
    color: colors.textSoft,
  },
});

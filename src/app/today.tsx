import Ionicons from "@expo/vector-icons/Ionicons";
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
import Button from "@/components/Button";
import { colors, formatPeso, radius } from "@/theme";

// One line of a receipt-style list: label on the left, amount on the right.
// A small component used only on this screen.
type LineProps = {
  label: string;
  amount: number;
  sign?: "+" | "−"; // optional: show + or − in front of the amount
  total?: boolean; // optional: the bold "=" line at the bottom
};

function Line(props: LineProps) {
  const sign = props.sign !== undefined ? props.sign + " " : "";
  return (
    <View style={props.total ? styles.totalLine : styles.line}>
      <Text style={props.total ? styles.lineLabelTotal : styles.lineLabel}>{props.label}</Text>
      <Text style={props.total ? styles.lineAmountTotal : styles.lineAmount}>
        {sign}
        {formatPeso(props.amount)}
      </Text>
    </View>
  );
}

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
  const period = isToday ? "today" : "in the last 7 days";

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
        Alert.alert(
          "Day closed",
          `${formatPeso(-difference)} SHORT. Check for sales or utang that weren't recorded.`
        );
      } else if (difference > 0) {
        Alert.alert(
          "Day closed",
          `${formatPeso(difference)} over. Maybe a sale or payment wasn't recorded.`
        );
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
      result = `${formatPeso(-closing.difference)} short`;
    } else if (closing.difference > 0) {
      result = `${formatPeso(closing.difference)} over`;
    }
    // characters 11–15 of "2026-10-18 20:05:00" = "20:05"
    closingText = `Closed ${closing.countedAt.slice(11, 16)} · ${result}`;
  }

  // In the close form: what the whole drawer should have = starting change + cash expected
  const startingChangeTyped = parseFloat(startText);
  const drawerShouldHave =
    (isNaN(startingChangeTyped) ? 0 : startingChangeTyped) + totals.cashExpected;

  // Everything above the best-sellers list. It goes in the FlatList's
  // ListHeaderComponent, so the WHOLE screen scrolls together.
  const header = (
    <View>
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

      {/* ── 1. SALES ── */}
      <View style={[styles.section, styles.salesSection]}>
        <View style={styles.sectionHead}>
          <Ionicons name="cart-outline" size={18} color={colors.green} />
          <Text style={styles.sectionTitle}>1 · SALES</Text>
        </View>
        <Text style={styles.explain}>Everything customers bought {period}, cash or utang.</Text>
        <Text style={[styles.big, { color: colors.green }]}>{formatPeso(totals.pesos)}</Text>
        <Text style={styles.small}>
          {totals.items} items · {totals.sales} sales
        </Text>
      </View>

      {/* ── 2. CASH ── */}
      <View style={[styles.section, styles.cashSection]}>
        <View style={styles.sectionHead}>
          <Ionicons name="wallet-outline" size={18} color={colors.orange} />
          <Text style={styles.sectionTitle}>2 · CASH {isToday ? "IN THE DRAWER" : "TAKEN IN"}</Text>
        </View>
        <Text style={styles.explain}>
          {isToday
            ? "How much of today's money should be in the drawer now."
            : "How much cash came in during these 7 days."}
        </Text>
        <Line label="Sales" amount={totals.pesos} />
        <Line label="Put on utang (not paid yet)" amount={totals.putOnUtang} sign="−" />
        <Line label="Utang paid back" amount={totals.paymentsReceived} sign="+" />
        <Line label="Expenses paid from the drawer" amount={totals.expensesFromDrawer} sign="−" />
        <Line label={isToday ? "Should be in the drawer" : "Cash in"} amount={totals.cashExpected} total />
        {isToday ? (
          <Text style={styles.small}>+ the starting change you put in this morning.</Text>
        ) : null}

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
            <Button
              title={closing !== null ? "Close again" : "Close the day"}
              icon="lock-closed-outline"
              color="orange"
              size="small"
              onPress={openClose}
            />
          </View>
        ) : null}
        {isToday ? (
          <Pressable onPress={() => router.push("/closings")}>
            <Text style={[styles.link, { color: colors.orange }]}>Closing history ›</Text>
          </Pressable>
        ) : null}
      </View>

      {/* ── 3. PROFIT ── */}
      <View style={[styles.section, styles.profitSection]}>
        <View style={styles.sectionHead}>
          <Ionicons name="trending-up-outline" size={18} color={colors.blue} />
          <Text style={styles.sectionTitle}>3 · TUBO (PROFIT)</Text>
        </View>
        <Text style={styles.explain}>
          What the store really earned {period}: selling price minus puhunan, minus expenses.
        </Text>
        <Line label="Profit on sales (price − puhunan)" amount={totals.profit} />
        <Line label="Expenses (all)" amount={totals.expenses} sign="−" />
        <Line label="Net profit" amount={totals.netProfit} total />
        {totals.pesosWithoutCost > 0 ? (
          <Text style={styles.warning}>
            ⚠ {formatPeso(totals.pesosWithoutCost)} of sales have no puhunan entered, so they
            aren't in the profit. Add the cost in Edit product.
          </Text>
        ) : null}
        <Pressable onPress={() => router.push("/expenses")}>
          <Text style={[styles.link, { color: colors.darkRed }]}>Expenses ›</Text>
        </Pressable>
      </View>

      <Text style={styles.listTitle}>Best-sellers {period}</Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      <FlatList
        data={byProduct}
        keyExtractor={(item) => item.productId.toString()}
        ListHeaderComponent={header}
        ListEmptyComponent={<Text style={styles.empty}>Nothing sold yet.</Text>}
        contentContainerStyle={styles.content}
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
          <Text style={styles.explain}>
            Count ALL the cash in the drawer. The app compares it with what should be there.
          </Text>

          <Text style={styles.label}>Starting change (put in this morning)</Text>
          <TextInput
            style={styles.input}
            placeholder="₱ 0"
            keyboardType="decimal-pad"
            value={startText}
            onChangeText={setStartText}
          />

          <View style={styles.expectBox}>
            <Line label="Starting change" amount={isNaN(startingChangeTyped) ? 0 : startingChangeTyped} />
            <Line label="Cash from today" amount={totals.cashExpected} sign="+" />
            <Line label="The drawer should have" amount={drawerShouldHave} total />
          </View>

          <Text style={styles.label}>Cash in the drawer now (count it all)</Text>
          <TextInput
            style={styles.input}
            placeholder="₱"
            keyboardType="decimal-pad"
            autoFocus
            value={drawerText}
            onChangeText={setDrawerText}
          />

          <Button
            title="Save"
            icon="checkmark-circle-outline"
            color="orange"
            size="big"
            style={styles.saveButton}
            onPress={handleSaveClose}
          />
          <Button
            title="Cancel"
            color="grey"
            outline
            style={styles.cancelButton}
            onPress={() => setCloseOpen(false)}
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  switchRow: {
    flexDirection: "row",
    marginBottom: 8,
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
    fontSize: 15,
    color: colors.textSoft,
    marginBottom: 8,
  },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  section: {
    padding: 14,
    borderRadius: radius.large,
    marginBottom: 10,
  },
  salesSection: {
    backgroundColor: colors.greenBg,
  },
  cashSection: {
    backgroundColor: colors.yellowBg,
  },
  profitSection: {
    backgroundColor: colors.blueBg,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "bold",
    color: colors.textSoft,
    letterSpacing: 1,
  },
  explain: {
    fontSize: 13,
    color: colors.textMuted,
    marginBottom: 8,
  },
  big: {
    fontSize: 34,
    fontWeight: "bold",
  },
  small: {
    fontSize: 13,
    color: colors.textSoft,
  },
  line: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 3,
  },
  totalLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 6,
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  lineLabel: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },
  lineAmount: {
    fontSize: 15,
    color: colors.text,
  },
  lineLabelTotal: {
    flex: 1,
    fontSize: 16,
    fontWeight: "bold",
    color: colors.text,
  },
  lineAmountTotal: {
    fontSize: 18,
    fontWeight: "bold",
    color: colors.text,
  },
  warning: {
    fontSize: 12,
    color: colors.textSoft,
    marginTop: 6,
  },
  link: {
    fontSize: 14,
    fontWeight: "bold",
    marginTop: 8,
  },
  closeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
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
  listTitle: {
    fontSize: 13,
    fontWeight: "bold",
    color: colors.textSoft,
    letterSpacing: 1,
    marginTop: 6,
    marginBottom: 4,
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
    width: 100,
    textAlign: "right",
    fontWeight: "bold",
  },
  empty: {
    fontSize: 16,
    textAlign: "center",
    marginTop: 20,
    color: colors.textSoft,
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
  expectBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 8,
    backgroundColor: colors.yellowBg,
  },
  saveButton: {
    marginTop: 24,
  },
  cancelButton: {
    marginTop: 8,
  },
});

import Ionicons from "@expo/vector-icons/Ionicons";
import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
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
  getSalesPerDay,
  getTodayDrawerCount,
  ProductSales,
  saveDrawerCount,
  SalesTotals,
} from "@/db";
import BarChart, { Bar } from "@/components/BarChart";
import Button from "@/components/Button";
import KeyboardSafe from "@/components/KeyboardSafe";
import { localDateText } from "@/dates";
import { formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// One line of a receipt-style list: label on the left, amount on the right.
// A small component used only on this screen.
type LineProps = {
  label: string;
  amount: number;
  sign?: "+" | "−"; // optional: show + or − in front of the amount
  total?: boolean; // optional: the bold "=" line at the bottom
};

function Line(props: LineProps) {
  const styles = useStyles(makeStyles);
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
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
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
  // The receipt-style details are hidden until "Show details" is tapped
  const [showDetails, setShowDetails] = useState(false);
  // The last 7 days for the chart (oldest first, today last)
  const [week, setWeek] = useState<Bar[]>([]);

  async function loadReport() {
    try {
      const loadedTotals = await getSalesTotals(db, days);
      setTotals(loadedTotals);
      const loadedByProduct = await getSalesByProduct(db, days);
      setByProduct(loadedByProduct);
      setWeek(await loadWeek());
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

  // Build the 7 chart bars. The database only returns days WITH sales,
  // so we make all 7 days ourselves and put in 0 for the empty ones.
  async function loadWeek(): Promise<Bar[]> {
    const perDay = await getSalesPerDay(db, 7);
    const bars: Bar[] = [];
    for (let daysAgo = 6; daysAgo >= 0; daysAgo--) {
      const date = new Date();
      date.setDate(date.getDate() - daysAgo); // go back `daysAgo` days
      const key = localDateText(date);
      const found = perDay.find((d) => d.day === key);
      bars.push({
        label: date.toLocaleDateString("en-PH", { weekday: "short" }), // "Mon"
        value: found !== undefined ? found.pesos : 0,
        highlight: daysAgo === 0, // today
      });
    }
    return bars;
  }

  // The ⓘ button: the explanations, only when asked for
  function explainNumbers() {
    Alert.alert(
      "What the numbers mean",
      "SALES: everything customers bought, cash or utang.  " +
        "CASH: the money that should be in the drawer (sales − utang − GCash/Maya + utang paid in cash − drawer expenses), " +
        "not counting the starting change.  " +
        "NET TUBO: what the store really earned (price − puhunan − expenses)."
    );
  }

  // Everything above the best-sellers list. It goes in the FlatList's
  // ListHeaderComponent, so the WHOLE screen scrolls together.
  const header = (
    <View>
      {/* Today / 7 days switch, and the ⓘ button */}
      <View style={styles.topRow}>
        <View style={styles.switchRow}>
          <Pressable style={isToday ? styles.switchOn : styles.switchOff} onPress={() => setDays(1)}>
            <Text style={isToday ? styles.switchOnText : styles.switchOffText}>Today</Text>
          </Pressable>
          <Pressable style={isToday ? styles.switchOff : styles.switchOn} onPress={() => setDays(7)}>
            <Text style={isToday ? styles.switchOffText : styles.switchOnText}>7 days</Text>
          </Pressable>
        </View>
        <Pressable onPress={explainNumbers} hitSlop={10}>
          <Ionicons name="information-circle-outline" size={26} color={colors.textMuted} />
        </Pressable>
      </View>
      <Text style={styles.date}>{isToday ? todayText : `Last 7 days, up to ${todayText}`}</Text>

      {/* The 3 numbers that matter, side by side */}
      <View style={styles.statRow}>
        <View style={[styles.stat, { backgroundColor: colors.greenBg }]}>
          <Ionicons name="cart-outline" size={16} color={colors.green} />
          <Text style={styles.statLabel}>Sales</Text>
          <Text style={[styles.statValue, { color: colors.green }]} numberOfLines={1} adjustsFontSizeToFit>
            {formatPeso(totals.pesos)}
          </Text>
          <Text style={styles.statSub}>{totals.items} items</Text>
        </View>
        <View style={[styles.stat, { backgroundColor: colors.yellowBg }]}>
          <Ionicons name="wallet-outline" size={16} color={colors.orange} />
          <Text style={styles.statLabel}>{isToday ? "Cash" : "Cash in"}</Text>
          <Text style={[styles.statValue, { color: colors.orange }]} numberOfLines={1} adjustsFontSizeToFit>
            {formatPeso(totals.cashExpected)}
          </Text>
          <Text style={styles.statSub}>{isToday ? "in drawer" : "7 days"}</Text>
        </View>
        <View style={[styles.stat, { backgroundColor: colors.blueBg }]}>
          <Ionicons name="trending-up-outline" size={16} color={colors.blue} />
          <Text style={styles.statLabel}>Net tubo</Text>
          <Text style={[styles.statValue, { color: colors.blue }]} numberOfLines={1} adjustsFontSizeToFit>
            {formatPeso(totals.netProfit)}
          </Text>
          <Text style={styles.statSub}>after expenses</Text>
        </View>
      </View>

      {/* Sales per day, last 7 days (like the chart in reference-8) */}
      <View style={styles.chartCard}>
        <Text style={styles.detailsTitle}>LAST 7 DAYS</Text>
        <View style={styles.gapTop}>
          <BarChart bars={week} />
        </View>
        {/* Forecast, best days, busy hours, running out, slow movers */}
        <Button
          title="Insights & forecast"
          icon="bulb-outline"
          color="blue"
          outline
          size="small"
          style={styles.gapTop}
          onPress={() => router.push("/insights")}
        />
      </View>

      {/* Close the day: one compact row, only on the Today view */}
      {isToday ? (
        <View style={styles.closeRow}>
          <Pressable style={styles.flex1} onPress={() => router.push("/closings")}>
            <Text style={closing === null ? styles.closeHint : closing.difference < 0 ? styles.closeShort : styles.closeOk}>
              {closing !== null ? closingText : "Not closed yet"}
            </Text>
            <Text style={styles.link}>History ›</Text>
          </Pressable>
          <Button
            title={closing !== null ? "Close again" : "Close the day"}
            icon="lock-closed-outline"
            color="orange"
            size="small"
            onPress={openClose}
          />
        </View>
      ) : null}

      {/* A short warning, only when profit is missing some sales */}
      {totals.pesosWithoutCost > 0 ? (
        <Text style={styles.warning}>
          ⚠ {formatPeso(totals.pesosWithoutCost)} of sales have no puhunan, so they're not in the tubo.
        </Text>
      ) : null}

      {/* The receipt-style details: hidden until asked for */}
      <Pressable style={styles.detailsToggle} onPress={() => setShowDetails(!showDetails)}>
        <Text style={styles.detailsToggleText}>{showDetails ? "Hide details" : "Show details"}</Text>
        <Ionicons name={showDetails ? "chevron-up" : "chevron-down"} size={16} color={colors.green} />
      </Pressable>
      {showDetails ? (
        <View style={styles.details}>
          <Text style={styles.detailsTitle}>Cash</Text>
          <Line label="Sales" amount={totals.pesos} />
          <Line label="Put on utang" amount={totals.putOnUtang} sign="−" />
          {/* GCash/Maya money goes to the phone, not the drawer */}
          <Line label="Paid by GCash" amount={totals.salesGcash} sign="−" />
          <Line label="Paid by Maya" amount={totals.salesMaya} sign="−" />
          <Line label="Utang paid back (cash)" amount={totals.paymentsCash} sign="+" />
          <Line label="Expenses from drawer" amount={totals.expensesFromDrawer} sign="−" />
          <Line label={isToday ? "In the drawer" : "Cash in"} amount={totals.cashExpected} total />

          <Text style={[styles.detailsTitle, styles.gapTop]}>Tubo</Text>
          <Line label="Profit on sales" amount={totals.profit} />
          <Line label="Expenses (all)" amount={totals.expenses} sign="−" />
          <Line label="Net tubo" amount={totals.netProfit} total />
          <Pressable onPress={() => router.push("/expenses")}>
            <Text style={[styles.link, styles.gapTop]}>Expenses ›</Text>
          </Pressable>
          <Pressable onPress={() => router.push("/transactions")}>
            <Text style={[styles.link, styles.gapTop]}>All transactions ›</Text>
          </Pressable>
        </View>
      ) : null}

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
        <KeyboardSafe>
          <ScrollView contentContainerStyle={styles.modal} keyboardShouldPersistTaps="handled">
            <Text style={styles.modalTitle}>Close the day</Text>
            <Text style={styles.explain}>
              Count ALL the cash in the drawer. The app compares it with what should be there.
            </Text>

            <Text style={styles.label}>Starting change (put in this morning)</Text>
            <TextInput
              placeholderTextColor={colors.textMuted}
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
              placeholderTextColor={colors.textMuted}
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
          </ScrollView>
        </KeyboardSafe>
      </Modal>
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
    },
    content: {
      padding: 12,
      paddingBottom: 32,
    },
    topRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    flex1: {
      flex: 1,
    },
    statRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 8,
    },
    stat: {
      flex: 1,
      padding: 10,
      borderRadius: radius.medium,
    },
    statLabel: {
      fontSize: font(12),
      color: colors.textSoft,
      marginTop: 2,
    },
    statValue: {
      fontSize: font(17),
      fontWeight: "bold",
    },
    statSub: {
      fontSize: font(11),
      color: colors.textMuted,
    },
    detailsToggle: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: 4,
      paddingVertical: 6,
    },
    detailsToggleText: {
      fontSize: font(14),
      fontWeight: "bold",
      color: colors.green,
    },
    details: {
      padding: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      marginBottom: 8,
    },
    detailsTitle: {
      fontSize: font(13),
      fontWeight: "bold",
      color: colors.textMuted,
      letterSpacing: 1,
    },
    gapTop: {
      marginTop: 10,
    },
    switchRow: {
      flex: 1,
      flexDirection: "row",
    },
    switchOn: {
      flex: 1,
      paddingVertical: 7,
      alignItems: "center",
      backgroundColor: colors.green,
      borderWidth: 1,
      borderColor: colors.green,
    },
    switchOff: {
      flex: 1,
      paddingVertical: 7,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.green,
      backgroundColor: colors.card,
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
      fontSize: font(13),
      color: colors.textMuted,
      marginTop: 6,
      marginBottom: 8,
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
      fontSize: font(15),
      color: colors.text,
    },
    lineAmount: {
      fontSize: font(15),
      color: colors.text,
    },
    lineLabelTotal: {
      flex: 1,
      fontSize: font(16),
      fontWeight: "bold",
      color: colors.text,
    },
    lineAmountTotal: {
      fontSize: font(18),
      fontWeight: "bold",
      color: colors.text,
    },
    warning: {
      fontSize: font(12),
      color: colors.textSoft,
      marginBottom: 6,
    },
    link: {
      fontSize: font(13),
      fontWeight: "bold",
      color: colors.orange,
    },
    chartCard: {
      padding: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      marginBottom: 8,
    },
    closeRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      padding: 10,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      marginBottom: 8,
    },
    closeHint: {
      flex: 1,
      fontSize: font(14),
      color: colors.textMuted,
    },
    closeOk: {
      flex: 1,
      fontSize: font(14),
      fontWeight: "bold",
      color: colors.green,
    },
    closeShort: {
      flex: 1,
      fontSize: font(14),
      fontWeight: "bold",
      color: colors.red,
    },
    listTitle: {
      fontSize: font(13),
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
      fontSize: font(16),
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
      fontSize: font(16),
      textAlign: "center",
      marginTop: 20,
      color: colors.textSoft,
    },
    modal: {
      flexGrow: 1, // in a ScrollView: at least full height, can grow longer
      padding: 16,
      paddingTop: 48,
    },
    explain: {
      fontSize: font(13),
      color: colors.textMuted,
      marginBottom: 8,
    },
    modalTitle: {
      fontSize: font(22),
      fontWeight: "bold",
    },
    label: {
      fontSize: font(14),
      color: colors.textMuted,
      marginTop: 12,
      marginBottom: 6,
    },
    input: {
      color: colors.text,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 10,
      fontSize: font(16),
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
}

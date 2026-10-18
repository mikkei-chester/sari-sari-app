import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";

import { getTodayByProduct, getTodayTotals, ProductSalesToday, TodayTotals } from "@/db";

// This file is the route "/today": today's sales report.
export default function TodayScreen() {
  const db = useSQLiteContext();
  const [totals, setTotals] = useState<TodayTotals | null>(null);
  const [byProduct, setByProduct] = useState<ProductSalesToday[]>([]);

  async function loadReport() {
    try {
      const loadedTotals = await getTodayTotals(db);
      setTotals(loadedTotals);
      const loadedByProduct = await getTodayByProduct(db);
      setByProduct(loadedByProduct);
    } catch (error) {
      console.log("Couldn't load today's report:", error);
    }
  }

  useFocusEffect(
    useCallback(() => {
      loadReport();
    }, [])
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

  return (
    <View style={styles.screen}>
      <Text style={styles.date}>{todayText}</Text>

      <View style={styles.totalBox}>
        <Text style={styles.totalLabel}>Sales today</Text>
        <Text style={styles.total}>₱{totals.pesos.toFixed(2)}</Text>
        <Text style={styles.totalDetail}>
          {totals.items} items · {totals.sales} sales
        </Text>
      </View>

      {/* Cash expected = what should be in the drawer from today's business */}
      <View style={styles.cashBox}>
        <Text style={styles.cashLabel}>Cash expected in the drawer</Text>
        <Text style={styles.cash}>₱{totals.cashExpected.toFixed(2)}</Text>
        <Text style={styles.cashDetail}>
          sales ₱{totals.pesos.toFixed(2)} − on utang ₱{totals.putOnUtang.toFixed(2)} + utang
          paid ₱{totals.paymentsReceived.toFixed(2)}
        </Text>
        <Text style={styles.cashHint}>Not counting the drawer's starting change.</Text>
      </View>

      <Text style={styles.label}>Sold today (best-sellers first)</Text>
      <FlatList
        data={byProduct}
        keyExtractor={(item) => item.productId.toString()}
        ListEmptyComponent={<Text style={styles.empty}>Nothing sold yet today.</Text>}
        renderItem={({ item, index }) => (
          <View style={styles.row}>
            {/* index = the row's position (0, 1, 2...), so +1 gives the rank */}
            <Text style={styles.rank}>{index + 1}.</Text>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.quantity}>×{item.quantity}</Text>
            <Text style={styles.pesos}>₱{item.pesos.toFixed(2)}</Text>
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
  date: {
    fontSize: 16,
    color: "#555",
    marginBottom: 8,
  },
  totalBox: {
    padding: 16,
    borderRadius: 8,
    backgroundColor: "#e8f5e9", // light green
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 14,
    color: "#555",
  },
  total: {
    fontSize: 36,
    fontWeight: "bold",
    color: "#2e7d32", // green
  },
  totalDetail: {
    fontSize: 14,
    color: "#555",
  },
  cashBox: {
    padding: 12,
    marginTop: 8,
    borderRadius: 8,
    backgroundColor: "#fff8e1", // light yellow
    alignItems: "center",
  },
  cashLabel: {
    fontSize: 14,
    color: "#555",
  },
  cash: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#e65100", // orange
  },
  cashDetail: {
    fontSize: 12,
    color: "#555",
    textAlign: "center",
  },
  cashHint: {
    fontSize: 11,
    color: "#999",
    marginTop: 2,
  },
  label: {
    fontSize: 14,
    color: "#777",
    marginTop: 16,
    marginBottom: 6,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  rank: {
    width: 28,
    color: "#777",
  },
  name: {
    flex: 1,
    fontSize: 16,
  },
  quantity: {
    width: 48,
    textAlign: "right",
    color: "#555",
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
    color: "#555",
  },
});

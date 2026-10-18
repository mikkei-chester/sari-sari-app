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

      <View style={styles.paymentsBox}>
        <Text style={styles.paymentsLabel}>Utang payments received</Text>
        <Text style={styles.payments}>₱{totals.paymentsReceived.toFixed(2)}</Text>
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
  paymentsBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 12,
    marginTop: 8,
    borderRadius: 8,
    backgroundColor: "#f3e5f5", // light purple
  },
  paymentsLabel: {
    fontSize: 14,
    color: "#555",
  },
  payments: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#6a1b9a", // purple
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

import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";

import { getLowStockProducts, Product } from "@/db";

// This file is the route "/low-stock".
export default function LowStockScreen() {
  const db = useSQLiteContext();
  const [products, setProducts] = useState<Product[]>([]);

  async function loadProducts() {
    try {
      const loaded = await getLowStockProducts(db);
      setProducts(loaded);
    } catch (error) {
      console.log("Couldn't load low-stock products:", error);
    }
  }

  // Reload every time this screen comes into view (see vault: useFocusEffect)
  useFocusEffect(
    useCallback(() => {
      loadProducts();
    }, [])
  );

  return (
    <View style={styles.screen}>
      <FlatList
        data={products}
        keyExtractor={(item) => item.id.toString()}
        // Shown instead of the list when there are no items
        ListEmptyComponent={
          <Text style={styles.empty}>Everything is stocked. 👍</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.name}>{item.name}</Text>
            <View style={styles.right}>
              <Text style={styles.stock}>
                {item.stock === 0 ? "OUT" : `${item.stock} left`}
              </Text>
              <Text style={styles.level}>alert at {item.lowStockLevel}</Text>
            </View>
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
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
  },
  name: {
    fontSize: 16,
    flex: 1,
  },
  right: {
    alignItems: "flex-end",
  },
  stock: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#d32f2f", // red
  },
  level: {
    fontSize: 12,
    color: "#777",
  },
  empty: {
    fontSize: 16,
    textAlign: "center",
    marginTop: 40,
    color: "#555",
  },
});

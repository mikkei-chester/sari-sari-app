import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from "react-native";

import { getArchivedProducts, Product, unarchiveProduct } from "@/db";

// This file is the route "/removed": products that were removed (archived).
export default function RemovedProductsScreen() {
  const db = useSQLiteContext();
  const [products, setProducts] = useState<Product[]>([]);

  async function loadProducts() {
    try {
      const loaded = await getArchivedProducts(db);
      setProducts(loaded);
    } catch (error) {
      console.log("Couldn't load removed products:", error);
    }
  }

  useFocusEffect(
    useCallback(() => {
      loadProducts();
    }, [])
  );

  async function handleBringBack(id: number) {
    try {
      await unarchiveProduct(db, id);
      await loadProducts(); // it disappears from this list
    } catch (error) {
      Alert.alert("Couldn't bring it back", String(error));
    }
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={products}
        keyExtractor={(item) => item.id.toString()}
        ListEmptyComponent={<Text style={styles.empty}>No removed products.</Text>}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={styles.details}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.info}>
                ₱{item.price.toFixed(2)} · {item.trackStock ? `${item.stock} left` : "loose"}
              </Text>
            </View>
            <Pressable style={styles.button} onPress={() => handleBringBack(item.id)}>
              <Text style={styles.buttonText}>Bring back</Text>
            </Pressable>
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
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
  },
  details: {
    flex: 1,
  },
  name: {
    fontSize: 16,
  },
  info: {
    fontSize: 14,
    color: "#777",
  },
  button: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: "#1565c0", // blue
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
  },
  empty: {
    fontSize: 16,
    textAlign: "center",
    marginTop: 40,
    color: "#555",
  },
});

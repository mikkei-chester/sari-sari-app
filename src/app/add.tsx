import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
} from "react-native";

import { addProduct } from "@/db";

// This file is the route "/add" (Expo Router: file name = screen address).
export default function AddProductScreen() {
  const db = useSQLiteContext();

  // One piece of state per box. TextInputs always give back text.
  const [name, setName] = useState("");
  const [priceText, setPriceText] = useState("");
  const [stockText, setStockText] = useState("");
  const [lowStockText, setLowStockText] = useState("5");

  async function handleSave() {
    // .trim() removes spaces at the start and end, so "   " counts as empty
    const cleanName = name.trim();
    // parseFloat keeps decimals: "12.50" -> 12.5
    const price = parseFloat(priceText);
    // Empty stock box means 0
    const stock = stockText === "" ? 0 : parseInt(stockText, 10);
    const lowStockLevel = parseInt(lowStockText, 10);

    // Check everything before saving. Stop at the first problem.
    if (cleanName === "") {
      Alert.alert("Missing name", "Type the product name.");
      return;
    }
    if (isNaN(price) || price <= 0) {
      Alert.alert("Invalid price", "Price must be a number bigger than 0.");
      return;
    }
    if (isNaN(stock) || stock < 0) {
      Alert.alert("Invalid stock", "Stock must be 0 or more.");
      return;
    }
    if (isNaN(lowStockLevel) || lowStockLevel < 0) {
      Alert.alert("Invalid low-stock alert", "Must be 0 or more.");
      return;
    }

    try {
      await addProduct(db, {
        name: cleanName,
        price: price,
        stock: stock,
        lowStockLevel: lowStockLevel,
      });
      // Go back to the list. The list reloads itself when it shows again.
      router.back();
    } catch (error) {
      Alert.alert("Couldn't save", String(error));
    }
  }

  return (
    // ScrollView so the form can scroll when the keyboard covers it
    <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
      <Text style={styles.label}>Name</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Piattos Cheese"
        value={name}
        onChangeText={setName}
        autoFocus
      />

      <Text style={styles.label}>Price (₱)</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. 18"
        keyboardType="decimal-pad"
        value={priceText}
        onChangeText={setPriceText}
      />

      <Text style={styles.label}>Starting stock</Text>
      <TextInput
        style={styles.input}
        placeholder="0"
        keyboardType="number-pad"
        value={stockText}
        onChangeText={setStockText}
      />

      <Text style={styles.label}>Low-stock alert at</Text>
      <TextInput
        style={styles.input}
        keyboardType="number-pad"
        value={lowStockText}
        onChangeText={setLowStockText}
      />

      <Pressable style={styles.saveButton} onPress={handleSave}>
        <Text style={styles.saveButtonText}>Save Product</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    padding: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: "#999",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 16,
  },
  saveButton: {
    marginTop: 24,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: "#2e7d32", // green
    alignItems: "center",
  },
  saveButtonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
});

import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { addCustomer, Customer, getCustomers } from "@/db";

// This file is the route "/customers": the people who can take utang.
export default function CustomersScreen() {
  const db = useSQLiteContext();
  const [customers, setCustomers] = useState<Customer[]>([]);
  // What's typed in the "new customer" box
  const [newName, setNewName] = useState("");

  async function loadCustomers() {
    try {
      const loaded = await getCustomers(db);
      setCustomers(loaded);
    } catch (error) {
      console.log("Couldn't load customers:", error);
    }
  }

  // Reload every time this screen comes into view
  useFocusEffect(
    useCallback(() => {
      loadCustomers();
    }, [])
  );

  async function handleAdd() {
    const cleanName = newName.trim();
    if (cleanName === "") {
      Alert.alert("Missing name", "Type the customer's name.");
      return;
    }

    try {
      await addCustomer(db, cleanName);
      setNewName(""); // empty the box for the next one
      await loadCustomers();
    } catch (error) {
      // Show just the message ("... is already on the list.")
      const message = error instanceof Error ? error.message : String(error);
      Alert.alert("Couldn't add", message);
    }
  }

  return (
    <View style={styles.screen}>
      <View style={styles.addRow}>
        <TextInput
          style={styles.input}
          placeholder="New customer name"
          value={newName}
          onChangeText={setNewName}
          // The keyboard's Enter/Done key also adds
          onSubmitEditing={handleAdd}
          returnKeyType="done"
        />
        <Pressable style={styles.addButton} onPress={handleAdd}>
          <Text style={styles.buttonText}>Add</Text>
        </Pressable>
      </View>

      <FlatList
        data={customers}
        keyExtractor={(item) => item.id.toString()}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <Text style={styles.empty}>No customers yet. Add the first one above.</Text>
        }
        renderItem={({ item }) => (
          // Tapping a customer opens their utang screen
          <Pressable
            style={styles.row}
            onPress={() =>
              router.push({ pathname: "/customer/[id]", params: { id: item.id } })
            }
          >
            <Text style={styles.name}>{item.name}</Text>
          </Pressable>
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
  addRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#999",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 16,
  },
  addButton: {
    marginLeft: 8,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 8,
    backgroundColor: "#2e7d32", // green
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  row: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
  },
  name: {
    fontSize: 18,
  },
  empty: {
    fontSize: 16,
    textAlign: "center",
    marginTop: 40,
    color: "#555",
  },
});

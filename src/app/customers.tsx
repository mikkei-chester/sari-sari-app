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

import { addCustomer, CustomerWithBalance, getCustomersWithBalance } from "@/db";
import { colors, formatPeso } from "@/theme";

// This file is the route "/customers": the people who can take utang.
export default function CustomersScreen() {
  const db = useSQLiteContext();
  const [customers, setCustomers] = useState<CustomerWithBalance[]>([]);
  // What's typed in the "new customer" box
  const [newName, setNewName] = useState("");

  async function loadCustomers() {
    try {
      const loaded = await getCustomersWithBalance(db);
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

  // All utang still outside the store, and how many people owe
  let totalOutside = 0;
  let peopleOwing = 0;
  for (const customer of customers) {
    if (customer.balance > 0) {
      totalOutside = totalOutside + customer.balance;
      peopleOwing = peopleOwing + 1;
    }
  }

  return (
    <View style={styles.screen}>
      <View style={styles.totalBox}>
        <Text style={styles.totalLabel}>
          Utang outside: {peopleOwing} {peopleOwing === 1 ? "person" : "people"}
        </Text>
        <Text style={styles.total}>{formatPeso(totalOutside)}</Text>
      </View>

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
            {item.balance > 0 ? (
              <Text style={styles.owes}>{formatPeso(item.balance)}</Text>
            ) : (
              <Text style={styles.paid}>paid</Text>
            )}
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
    borderColor: colors.border,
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
    backgroundColor: colors.green,
  },
  buttonText: {
    color: colors.white,
    fontWeight: "bold",
    fontSize: 16,
  },
  totalBox: {
    padding: 12,
    borderRadius: 8,
    backgroundColor: colors.purpleBg,
    alignItems: "center",
    marginBottom: 12,
  },
  totalLabel: {
    fontSize: 14,
    color: colors.textSoft,
  },
  total: {
    fontSize: 28,
    fontWeight: "bold",
    color: colors.purple,
  },
  owes: {
    fontSize: 18,
    fontWeight: "bold",
    color: colors.purple,
  },
  paid: {
    fontSize: 14,
    color: colors.green,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  name: {
    flex: 1,
    fontSize: 18,
  },
  empty: {
    fontSize: 16,
    textAlign: "center",
    marginTop: 40,
    color: colors.textSoft,
  },
});

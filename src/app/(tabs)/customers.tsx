import Ionicons from "@expo/vector-icons/Ionicons";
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

import Button from "@/components/Button";
import Card from "@/components/Card";
import { addCustomer, CustomerWithBalance, getCustomersWithBalance } from "@/db";
import { cardShadow, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// This file is the route "/customers": the people who can take utang.
export default function CustomersScreen() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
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
      <FlatList
        data={customers}
        keyExtractor={(item) => item.id.toString()}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        // Everything above the list scrolls with it
        ListHeaderComponent={
          <View>
            {/* Purple summary card, like the green Today card */}
            <View style={styles.totalCard}>
              <Text style={styles.totalLabel}>Utang outside</Text>
              <Text style={styles.total}>{formatPeso(totalOutside)}</Text>
              <Text style={styles.totalSub}>
                {peopleOwing} {peopleOwing === 1 ? "person owes" : "people owe"} the store
              </Text>
            </View>

            <Card>
              <Text style={styles.cardTitle}>New customer</Text>
              <View style={styles.addRow}>
                <TextInput
                  style={styles.input}
                  placeholder="Name (e.g. Aling Nena)"
                  placeholderTextColor={colors.textMuted}
                  value={newName}
                  onChangeText={setNewName}
                  // The keyboard's Enter/Done key also adds
                  onSubmitEditing={handleAdd}
                  returnKeyType="done"
                />
                <Button title="Add" icon="person-add-outline" color="purple" style={styles.gapLeft} onPress={handleAdd} />
              </View>
            </Card>

            <Text style={styles.sectionTitle}>Customers</Text>
          </View>
        }
        ListEmptyComponent={
          <Text style={styles.empty}>No customers yet. Add the first one above.</Text>
        }
        renderItem={({ item }) => (
          // Tapping a customer opens their utang screen
          <Pressable
            style={({ pressed }) => [styles.row, pressed ? styles.pressed : null]}
            onPress={() => router.push({ pathname: "/customer/[id]", params: { id: item.id } })}
          >
            {/* A round "avatar" with the first letter of the name */}
            <View style={styles.avatar}>
              <Text style={styles.avatarLetter}>{item.name.charAt(0).toUpperCase()}</Text>
            </View>
            <Text style={styles.name} numberOfLines={1}>
              {item.name}
            </Text>
            {item.balance > 0 ? (
              <Text style={[styles.pill, styles.pillOwes]}>owes {formatPeso(item.balance)}</Text>
            ) : (
              <Text style={[styles.pill, styles.pillPaid]}>paid</Text>
            )}
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>
        )}
      />
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
    },
    content: {
      padding: 16,
      paddingBottom: 40,
    },
    pressed: {
      opacity: 0.7,
    },
    totalCard: {
      padding: 16,
      borderRadius: radius.large,
      backgroundColor: colors.purple,
      marginBottom: 12,
    },
    totalLabel: {
      fontSize: font(14),
      color: colors.white,
      opacity: 0.9,
    },
    total: {
      fontSize: font(32),
      fontWeight: "bold",
      color: colors.white,
      marginTop: 2,
    },
    totalSub: {
      fontSize: font(13),
      color: colors.white,
      opacity: 0.85,
    },
    cardTitle: {
      fontSize: font(16),
      fontWeight: "bold",
      color: colors.text,
      marginBottom: 8,
    },
    addRow: {
      flexDirection: "row",
      alignItems: "center",
    },
    input: {
      flex: 1,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.medium,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: font(16),
      color: colors.text,
      backgroundColor: colors.card,
    },
    gapLeft: {
      marginLeft: 8,
    },
    sectionTitle: {
      fontSize: font(18),
      fontWeight: "bold",
      color: colors.text,
      marginBottom: 8,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      marginBottom: 8,
      ...cardShadow,
    },
    avatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.purpleBg,
      alignItems: "center",
      justifyContent: "center",
    },
    avatarLetter: {
      fontSize: font(18),
      fontWeight: "bold",
      color: colors.purple,
    },
    name: {
      flex: 1,
      fontSize: font(17),
      fontWeight: "bold",
      color: colors.text,
    },
    pill: {
      fontSize: font(13),
      fontWeight: "bold",
      paddingVertical: 3,
      paddingHorizontal: 10,
      borderRadius: 999,
      overflow: "hidden",
    },
    pillOwes: {
      color: colors.purple,
      backgroundColor: colors.purpleBg,
    },
    pillPaid: {
      color: colors.green,
      backgroundColor: colors.greenBg,
    },
    empty: {
      fontSize: font(16),
      textAlign: "center",
      marginTop: 30,
      color: colors.textSoft,
    },
  });
}

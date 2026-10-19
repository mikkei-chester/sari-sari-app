import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { Alert, FlatList, StyleSheet, Text, View } from "react-native";

import Badge from "@/components/Badge";
import Button from "@/components/Button";
import Card from "@/components/Card";
import EmptyState from "@/components/EmptyState";
import Header from "@/components/Header";
import Input from "@/components/Input";
import Money from "@/components/Money";
import PressableScale from "@/components/PressableScale";
import Sheet from "@/components/Sheet";
import { addCustomer, CustomerWithBalance, getCustomersWithBalance } from "@/db";
import { cardShadow, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { daysOld, daysText, OLD_UTANG_DAYS } from "@/utang";

// This file is the route "/customers" (the Utang tab): everyone who owes the
// store, the biggest amount first, with the total on top.
export default function CustomersScreen() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const db = useSQLiteContext();
  const [customers, setCustomers] = useState<CustomerWithBalance[]>([]);
  const [search, setSearch] = useState("");
  // The "New customer" sheet
  const [addOpen, setAddOpen] = useState(false);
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
      setAddOpen(false);
      await loadCustomers();
    } catch (error) {
      // Show just the message ("... is already on the list.")
      const message = error instanceof Error ? error.message : String(error);
      Alert.alert("Couldn't add", message);
    }
  }

  // All utang still outside the store, how many people owe, and how many
  // have had unpaid utang for more than 30 days
  let totalOutside = 0;
  let peopleOwing = 0;
  let peopleOld = 0;
  for (const customer of customers) {
    if (customer.balance > 0) {
      totalOutside = totalOutside + customer.balance;
      peopleOwing = peopleOwing + 1;
      if (customer.unpaidSince !== null && daysOld(customer.unpaidSince) > OLD_UTANG_DAYS) {
        peopleOld = peopleOld + 1;
      }
    }
  }

  // Biggest utang first; people who owe nothing at the bottom, A to Z.
  // [...customers] makes a COPY first: sort() changes the list it's called on,
  // and we must never change state directly.
  const searchText = search.trim().toLowerCase();
  const sorted = [...customers]
    .filter((customer) => customer.name.toLowerCase().includes(searchText))
    .sort((a, b) => {
      if (b.balance !== a.balance) {
        return b.balance - a.balance; // bigger balance → earlier in the list
      }
      return a.name.localeCompare(b.name); // same balance → A to Z
    });

  return (
    <View style={styles.screen}>
      <FlatList
        data={sorted}
        keyExtractor={(item) => item.id.toString()}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        // Everything above the list scrolls with it
        ListHeaderComponent={
          <View>
            {/* Purple total card, like the green money card on Home */}
            <View style={styles.totalCard}>
              <Text style={styles.totalLabel}>Utang outside</Text>
              <Money value={totalOutside} size={34} color={colors.white} countUp />
              <Text style={styles.totalSub}>
                {peopleOwing} {peopleOwing === 1 ? "person owes" : "people owe"} the store
              </Text>
              {peopleOld > 0 ? (
                <Text style={styles.totalOld}>
                  ⚠ {peopleOld} {peopleOld === 1 ? "has" : "have"} owed for more than {OLD_UTANG_DAYS} days
                </Text>
              ) : null}
            </View>

            <Button
              title="New customer"
              icon="person-add-outline"
              color="purple"
              outline
              onPress={() => setAddOpen(true)}
            />

            {customers.length > 0 ? (
              <>
                <Header title="Customers" />
                <Input
                  placeholder="Search a name…"
                  value={search}
                  onChangeText={setSearch}
                  accessibilityLabel="Search customers"
                  containerStyle={styles.search}
                />
              </>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          customers.length === 0 ? (
            <EmptyState
              icon="people-outline"
              title="No customers yet"
              message="Add the people who take utang, then record what they take and pay."
              actionLabel="New customer"
              onAction={() => setAddOpen(true)}
            />
          ) : (
            <EmptyState icon="search-outline" title="Nobody with that name" />
          )
        }
        renderItem={({ item }) => {
          const owes = item.balance > 0;
          const days = item.unpaidSince !== null ? daysOld(item.unpaidSince) : 0;
          const isOld = owes && days > OLD_UTANG_DAYS;
          return (
            // Tapping a customer opens their utang screen
            <PressableScale
              style={[styles.row, isOld ? styles.rowOld : null]}
              onPress={() => router.push({ pathname: "/customer/[id]", params: { id: item.id } })}
              accessibilityLabel={
                owes ? `${item.name}, owes ${item.balance} pesos` : `${item.name}, paid`
              }
            >
              {/* A round "avatar" with the first letter of the name */}
              <View style={styles.avatar}>
                <Text style={styles.avatarLetter}>{item.name.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={styles.flex1}>
                <Text style={styles.name} numberOfLines={1}>
                  {item.name}
                </Text>
                {owes && item.unpaidSince !== null ? (
                  <Text style={[styles.since, isOld ? styles.sinceOld : null]}>
                    owing since {item.unpaidSince.slice(5, 10)} · {daysText(days)}
                  </Text>
                ) : null}
              </View>
              {owes ? (
                <View style={styles.right}>
                  <Money value={item.balance} size={17} color={colors.purple} />
                  {isOld ? <Badge text={`${OLD_UTANG_DAYS}+ days`} tone="red" /> : null}
                </View>
              ) : (
                <Badge text="paid" tone="green" />
              )}
            </PressableScale>
          );
        }}
      />

      {/* New customer: a sheet that slides up */}
      <Sheet visible={addOpen} title="New customer" onClose={() => setAddOpen(false)}>
        <Input
          label="Name"
          placeholder="e.g. Aling Nena"
          value={newName}
          onChangeText={setNewName}
          autoFocus
          // The keyboard's Enter/Done key also saves
          onSubmitEditing={handleAdd}
          returnKeyType="done"
          containerStyle={styles.sheetInput}
        />
        <Button title="Add customer" icon="person-add-outline" color="purple" size="big" onPress={handleAdd} />
      </Sheet>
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
    flex1: {
      flex: 1,
    },
    totalCard: {
      padding: 16,
      borderRadius: radius.large,
      backgroundColor: colors.purple,
      marginBottom: 12,
      ...cardShadow,
    },
    totalLabel: {
      fontSize: font(14),
      fontWeight: "bold",
      color: colors.white,
      opacity: 0.9,
    },
    totalSub: {
      fontSize: font(14),
      color: colors.white,
      opacity: 0.9,
    },
    totalOld: {
      fontSize: font(14),
      fontWeight: "bold",
      color: colors.yellow,
      marginTop: 6,
    },
    search: {
      marginBottom: 10,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      minHeight: 64,
      padding: 12,
      borderRadius: radius.medium,
      borderWidth: 1.5,
      borderColor: colors.card, // invisible, so old rows can turn it red without moving
      backgroundColor: colors.card,
      marginBottom: 8,
      ...cardShadow,
    },
    rowOld: {
      borderColor: colors.red,
    },
    avatar: {
      width: 44,
      height: 44,
      borderRadius: 22,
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
      fontSize: font(17),
      fontWeight: "bold",
      color: colors.text,
    },
    since: {
      fontSize: font(13),
      color: colors.textMuted,
      marginTop: 2,
    },
    sinceOld: {
      color: colors.red,
      fontWeight: "bold",
    },
    right: {
      alignItems: "flex-end",
      gap: 4,
    },
    sheetInput: {
      marginBottom: 14,
    },
  });
}

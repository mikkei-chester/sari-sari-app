import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, FlatList, StyleSheet, Text, View } from "react-native";

import Gradient from "@/components/Gradient";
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
import { cardShadow, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { daysOld, OLD_UTANG_DAYS, shortDate } from "@/utang";

// This file is the route "/customers" (the Utang tab): everyone who owes the
// store, the biggest amount first, with the total on top.
export default function CustomersScreen() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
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
      Alert.alert(t("utang.missingName"), t("utang.missingNameMessage"));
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
      Alert.alert(t("utang.couldntAdd"), message);
    }
  }

  // "today" / "yesterday" / "5 days", in the chosen language
  function daysWords(days: number): string {
    if (days <= 0) {
      return t("common.today");
    }
    if (days === 1) {
      return t("common.yesterday");
    }
    return t("common.daysCount", { count: days });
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
            <Gradient tone="purple" style={styles.totalCard}>
              <Text style={styles.totalLabel}>{t("utang.outside")}</Text>
              <Money value={totalOutside} size={34} color={colors.white} countUp />
              <Text style={styles.totalSub}>
                {peopleOwing === 1 ? t("utang.peopleOweOne") : t("utang.peopleOweMany", { count: peopleOwing })}
              </Text>
              {peopleOld > 0 ? (
                <Text style={styles.totalOld}>
                  {peopleOld === 1
                    ? t("utang.oldOne", { days: OLD_UTANG_DAYS })
                    : t("utang.oldMany", { count: peopleOld, days: OLD_UTANG_DAYS })}
                </Text>
              ) : null}
            </Gradient>

            <Button
              title={t("utang.newCustomer")}
              icon="person-add-outline"
              color="purple"
              outline
              onPress={() => setAddOpen(true)}
            />

            {customers.length > 0 ? (
              <>
                <Header title={t("utang.customers")} />
                <Input
                  placeholder={t("utang.searchPlaceholder")}
                  value={search}
                  onChangeText={setSearch}
                  accessibilityLabel={t("utang.searchPlaceholder")}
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
              title={t("utang.noCustomers")}
              message={t("utang.noCustomersMessage")}
              actionLabel={t("utang.newCustomer")}
              onAction={() => setAddOpen(true)}
            />
          ) : (
            <EmptyState icon="search-outline" title={t("utang.nobodyFound")} />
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
                owes
                  ? t("utang.owesLabel", { name: item.name, amount: formatPeso(item.balance) })
                  : t("utang.paidLabel", { name: item.name })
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
                  <Text style={[styles.since, isOld ? styles.sinceOld : null]} numberOfLines={1}>
                    {t("utang.owingSince", { date: shortDate(item.unpaidSince), days: daysWords(days) })}
                  </Text>
                ) : null}
              </View>
              {owes ? (
                <View style={styles.right}>
                  <Money value={item.balance} size={17} color={colors.purple} />
                  {isOld ? <Badge text={t("utang.oldBadge", { days: OLD_UTANG_DAYS })} tone="red" /> : null}
                </View>
              ) : (
                <Badge text={t("utang.paid")} tone="green" />
              )}
            </PressableScale>
          );
        }}
      />

      {/* New customer: a sheet that slides up */}
      <Sheet visible={addOpen} title={t("utang.newCustomer")} onClose={() => setAddOpen(false)}>
        <Input
          label={t("utang.name")}
          placeholder={t("utang.namePlaceholder")}
          value={newName}
          onChangeText={setNewName}
          autoFocus
          // The keyboard's Enter/Done key also saves
          onSubmitEditing={handleAdd}
          returnKeyType="done"
          containerStyle={styles.sheetInput}
        />
        <Button title={t("utang.addCustomer")} icon="person-add-outline" color="purple" size="big" onPress={handleAdd} />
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

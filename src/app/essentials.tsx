import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useTranslation } from "react-i18next";
import { useCallback, useState } from "react";
import { Pressable, SectionList, StyleSheet, Text, TextInput, View } from "react-native";

import Button from "@/components/Button";
import Icon from "@/components/Icon";
import EmptyState from "@/components/EmptyState";
import { getAllProducts } from "@/db";
import { Essential, ESSENTIALS } from "@/essentials";
import { cardShadow, fonts, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { waitForSaves } from "@/pendingSave";

// This file is the route "/essentials": a starter list of common sari-sari
// products (src/essentials.ts). Tap one → the Add form opens with its name and
// category filled in; you only type the price and stock.
export default function EssentialsScreen() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  // Names (lowercase) of products already in the store, to show "✓ added"
  const [haveNames, setHaveNames] = useState<string[]>([]);
  const [search, setSearch] = useState("");

  // Reload when coming back from the Add form, so the new one shows "✓ added"
  useFocusEffect(
    useCallback(() => {
      async function load() {
        try {
          await waitForSaves(); // a product just added may still be saving
          const products = await getAllProducts(db);
          setHaveNames(products.map((p) => p.name.trim().toLowerCase()));
        } catch (error) {
          console.log("Couldn't load products:", error);
        }
      }
      load();
    }, [])
  );

  function open(item: Essential) {
    router.push({
      pathname: "/add",
      params: { name: item.name, category: item.category, loose: item.loose ? "1" : "0" },
    });
  }

  // Group the list by category for the SectionList:
  // [{ title: "Drinks", data: [...] }, { title: "Snacks", data: [...] }, ...]
  const searchText = search.trim().toLowerCase();
  const sections: { title: string; data: Essential[] }[] = [];
  for (const item of ESSENTIALS) {
    if (!item.name.toLowerCase().includes(searchText)) {
      continue;
    }
    let section = sections.find((s) => s.title === item.category);
    if (section === undefined) {
      section = { title: item.category, data: [] };
      sections.push(section);
    }
    section.data.push(item);
  }

  return (
    // SectionList = a FlatList with a header above each group (section)
    <SectionList
      sections={sections}
      keyExtractor={(item) => item.name}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      stickySectionHeadersEnabled={false}
      ListHeaderComponent={
        <View>
          <Text style={styles.intro}>{t("essentials.intro")}</Text>
          {/* Not on this list? The setup guide starts here, so the empty form is one tap away */}
          <Button
            title={t("essentials.addOwn")}
            cartoon="add-product"
            color="green"
            outline
            style={styles.addOwn}
            onPress={() => router.push("/add")}
          />
          <View style={styles.searchBar}>
            <Icon name="search" size={18} color={colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder={t("essentials.search")}
              placeholderTextColor={colors.textMuted}
              value={search}
              onChangeText={setSearch}
            />
          </View>
        </View>
      }
      renderSectionHeader={({ section }) => <Text style={styles.sectionTitle}>{section.title}</Text>}
      // Nothing found: add what was searched, with the name filled in
      ListEmptyComponent={
        <EmptyState
          icon="search-outline"
          title={t("empty.noMatchTitle")}
          message={t("empty.noMatchMessage")}
          actionLabel={t("home.addAsProduct", { name: search.trim() })}
          onAction={() => router.push({ pathname: "/add", params: { name: search.trim() } })}
        />
      }
      renderItem={({ item }) => {
        const have = haveNames.includes(item.name.toLowerCase());
        return (
          <Pressable
            style={({ pressed }) => [styles.row, pressed ? styles.pressed : null]}
            onPress={() => open(item)}
            accessibilityRole="button"
          >
            <Text style={styles.name} numberOfLines={1}>
              {item.name}
            </Text>
            {item.loose ? <Text style={styles.loose}>loose</Text> : null}
            {have ? (
              <Text style={styles.added}>✓ added</Text>
            ) : (
              <Icon name="add-circle" size={22} color={colors.green} />
            )}
          </Pressable>
        );
      }}
    />
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    content: {
      padding: 12,
      paddingBottom: 32,
    },
    addOwn: {
      marginBottom: 10,
    },
    intro: {
      fontSize: font(13),
      color: colors.textSoft,
      marginBottom: 8,
    },
    searchBar: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 12,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      marginBottom: 4,
      ...cardShadow,
    },
    searchInput: {
      flex: 1,
      paddingHorizontal: 8,
      paddingVertical: 9,
      fontSize: font(15),
      color: colors.text,
    },
    sectionTitle: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textMuted,
      letterSpacing: 1,
      marginTop: 12,
      marginBottom: 6,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      padding: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      marginBottom: 6,
    },
    pressed: {
      opacity: 0.7,
    },
    name: {
      flex: 1,
      fontSize: font(15),
      color: colors.text,
    },
    loose: {
      fontSize: font(11),
      fontFamily: fonts.label,
      color: colors.textSoft,
      backgroundColor: colors.greyBg,
      paddingVertical: 1,
      paddingHorizontal: 8,
      borderRadius: 999,
      overflow: "hidden",
    },
    added: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.green,
    },
  });
}

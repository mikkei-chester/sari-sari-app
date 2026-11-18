import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useTranslation } from "react-i18next";
import { useCallback, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import EmptyState from "@/components/EmptyState";
import Button from "@/components/Button";
import { getArchivedProducts, Product, unarchiveProduct } from "@/db";
import { cardShadow, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { sarryAlert } from "@/dialog";
import { listFade } from "@/motion";
import { useRemembered } from "@/peek";

// This file is the route "/removed": products that were removed (archived).
export default function RemovedProductsScreen() {
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  // The removed products as last seen (null = first open since the app
  // started, still reading), so the page never slides in empty
  const memory = useRemembered<Product[]>("removed");
  const products = memory.data ?? []; // ?? = "if null, use this instead"
  const loaded = memory.data !== null;

  async function loadProducts() {
    try {
      memory.remember(await getArchivedProducts(db));
    } catch (error) {
      console.log("Couldn't load removed products:", error);
      memory.remember([]); // show the screen anyway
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
      sarryAlert(t("removed.couldntBringBack"), String(error));
    }
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={products}
        keyExtractor={(item) => item.id.toString()}
        // "Nothing removed" only once we know (never during the first read)
        ListEmptyComponent={
          loaded ? <EmptyState icon="archive-outline" title={t("empty.removedTitle")} message={t("empty.removedMessage")} /> : null
        }
        renderItem={({ item, index }) => (
          // Stack in: the rows rise in one after another
          <Animated.View entering={listFade(index)}>
          <View style={styles.row}>
            <View style={styles.details}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.info}>
                {item.price > 0 ? formatPeso(item.price) : t("priceAsk.setPrice")} · {item.trackStock ? `${item.stock} left` : "loose"}
              </Text>
            </View>
            <Button
              title="Bring back"
              mIcon="unarchive"
              color="blue"
              outline
              size="small"
              onPress={() => handleBringBack(item.id)}
            />
          </View>
          </Animated.View>
        )}
      />
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      padding: 16,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      padding: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      marginBottom: 8,
      ...cardShadow,
    },
    details: {
      flex: 1,
    },
    name: {
      color: colors.text, // dark mode: never the default black
      fontSize: font(16),
    },
    info: {
      fontSize: font(14),
      color: colors.textMuted,
    },
  });
}

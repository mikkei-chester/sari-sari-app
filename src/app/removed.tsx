import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useTranslation } from "react-i18next";
import { useCallback, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";

import EmptyState from "@/components/EmptyState";
import Button from "@/components/Button";
import { getArchivedProducts, Product, unarchiveProduct } from "@/db";
import { cardShadow, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { sarryAlert } from "@/dialog";

// This file is the route "/removed": products that were removed (archived).
export default function RemovedProductsScreen() {
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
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
      sarryAlert(t("removed.couldntBringBack"), String(error));
    }
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={products}
        keyExtractor={(item) => item.id.toString()}
        ListEmptyComponent={<EmptyState icon="archive-outline" title={t("empty.removedTitle")} message={t("empty.removedMessage")} />}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={styles.details}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.info}>
                {formatPeso(item.price)} · {item.trackStock ? `${item.stock} left` : "loose"}
              </Text>
            </View>
            <Button
              title="Bring back"
              icon="arrow-undo-outline"
              color="blue"
              outline
              size="small"
              onPress={() => handleBringBack(item.id)}
            />
          </View>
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

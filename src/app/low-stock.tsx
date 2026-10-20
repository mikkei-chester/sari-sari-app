import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { Alert, FlatList, Share, StyleSheet, Text, View } from "react-native";

import Button from "@/components/Button";
import { getLowStockProducts, Product } from "@/db";
import { cardShadow, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// This file is the route "/low-stock".
export default function LowStockScreen() {
  const styles = useStyles(makeStyles);
  const db = useSQLiteContext();
  const [products, setProducts] = useState<Product[]>([]);

  async function loadProducts() {
    try {
      const loaded = await getLowStockProducts(db);
      setProducts(loaded);
    } catch (error) {
      console.log("Couldn't load low-stock products:", error);
    }
  }

  // Reload every time this screen comes into view (see vault: useFocusEffect)
  useFocusEffect(
    useCallback(() => {
      loadProducts();
    }, [])
  );

  // Send the list as a text message (Messenger, SMS...) for the supplier trip.
  // Share is built into React Native: it shares TEXT, no file needed.
  async function handleShare() {
    // One line per product, e.g. "- Coke Mismo: 1 left (alert at 6)"
    const lines = products.map((product) => {
      const left = product.stock === 0 ? "OUT" : `${product.stock} left`;
      return `- ${product.name}: ${left} (alert at ${product.lowStockLevel})`;
    });
    const today = new Date().toLocaleDateString("en-PH", { month: "long", day: "numeric" });
    // "\n" = a new line inside the text
    const message = `Shopping list, ${today}:\n${lines.join("\n")}`;

    try {
      await Share.share({ message: message });
    } catch (error) {
      Alert.alert("Couldn't share", String(error));
    }
  }

  return (
    <View style={styles.screen}>
      {/* Only when there's something to buy */}
      {products.length > 0 ? (
        <Button
          title={`Share shopping list (${products.length})`}
          icon="share-social-outline"
          color="blue"
          style={styles.shareButton}
          onPress={handleShare}
        />
      ) : null}

      <FlatList
        data={products}
        keyExtractor={(item) => item.id.toString()}
        // Shown instead of the list when there are no items
        ListEmptyComponent={
          <Text style={styles.empty}>Everything is stocked. 👍</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.name}>{item.name}</Text>
            <View style={styles.right}>
              <Text style={styles.stock}>
                {item.stock === 0 ? "OUT" : `${item.stock} left`}
              </Text>
              <Text style={styles.level}>alert at {item.lowStockLevel}</Text>
            </View>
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
    shareButton: {
      marginBottom: 12,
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
    name: {
      color: colors.text, // dark mode: never the default black
      fontSize: font(16),
      flex: 1,
    },
    right: {
      alignItems: "flex-end",
    },
    stock: {
      fontSize: font(16),
      fontWeight: "bold",
      color: colors.red,
    },
    level: {
      fontSize: font(12),
      color: colors.textMuted,
    },
    empty: {
      fontSize: font(16),
      textAlign: "center",
      marginTop: 40,
      color: colors.textSoft,
    },
  });
}

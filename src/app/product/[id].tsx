import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { archiveProduct, getProductById, Product } from "@/db";

// This file is the route "/product/[id]".
// The [id] in the file name is a placeholder: "/product/3" opens this screen with id = "3".
export default function ProductDetailScreen() {
  const db = useSQLiteContext();

  // Read the [id] part of the address. It always comes as text.
  const params = useLocalSearchParams<{ id: string }>();
  const id = parseInt(params.id, 10);

  // `Product | null`: null while loading, or if the product doesn't exist
  const [product, setProduct] = useState<Product | null>(null);
  const [loaded, setLoaded] = useState(false);

  async function loadProduct() {
    try {
      const found = await getProductById(db, id);
      setProduct(found);
    } catch (error) {
      console.log("Couldn't load product:", error);
    }
    setLoaded(true);
  }

  useFocusEffect(
    useCallback(() => {
      loadProduct();
    }, [id])
  );

  // Ask first, because a wrong tap here would hide a product.
  // Alert.alert can take a list of buttons. Each button can have an
  // onPress function that runs when it's tapped.
  function confirmRemove() {
    Alert.alert(
      "Remove product?",
      "It disappears from the lists. Its past sales are kept.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Remove", style: "destructive", onPress: handleRemove },
      ]
    );
  }

  async function handleRemove() {
    try {
      await archiveProduct(db, id);
      router.back(); // back to the list, which reloads without this product
    } catch (error) {
      Alert.alert("Couldn't remove", String(error));
    }
  }

  // Still loading: show nothing yet
  if (!loaded) {
    return null;
  }

  if (product === null) {
    return (
      <View style={styles.screen}>
        <Text style={styles.label}>Product not found.</Text>
      </View>
    );
  }

  const isLow = product.stock <= product.lowStockLevel;

  return (
    <View style={styles.screen}>
      {/* Puts the product's name in the header at the top */}
      <Stack.Screen options={{ title: product.name }} />

      <Text style={styles.name}>{product.name}</Text>

      <Text style={styles.label}>Price</Text>
      <Text style={styles.value}>₱{product.price.toFixed(2)}</Text>

      <Text style={styles.label}>In stock</Text>
      <Text style={isLow ? styles.lowValue : styles.value}>{product.stock}</Text>

      <Text style={styles.label}>Low-stock alert at</Text>
      <Text style={styles.value}>{product.lowStockLevel}</Text>

      <Pressable
        style={styles.editButton}
        onPress={() =>
          router.push({ pathname: "/edit/[id]", params: { id: product.id } })
        }
      >
        <Text style={styles.editButtonText}>Edit</Text>
      </Pressable>

      <Pressable style={styles.removeButton} onPress={confirmRemove}>
        <Text style={styles.editButtonText}>Remove</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 16,
  },
  name: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    color: "#777",
    marginTop: 16,
  },
  value: {
    fontSize: 22,
    fontWeight: "bold",
  },
  lowValue: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#d32f2f", // red
  },
  editButton: {
    marginTop: 32,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: "#1565c0", // blue
    alignItems: "center",
  },
  removeButton: {
    marginTop: 12,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: "#d32f2f", // red
    alignItems: "center",
  },
  editButtonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
});

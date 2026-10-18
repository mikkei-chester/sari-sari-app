import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { archiveProduct, getProductById, Product, sell } from "@/db";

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
  // How many to sell with the big Sell button
  const [quantity, setQuantity] = useState(1);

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

  // – and + buttons. Never below 1.
  function decreaseQuantity() {
    if (quantity > 1) {
      setQuantity(quantity - 1);
    }
  }

  // Never more than what's in stock
  function increaseQuantity() {
    if (product !== null && quantity < product.stock) {
      setQuantity(quantity + 1);
    }
  }

  async function handleSell() {
    if (product === null) {
      return;
    }
    try {
      await sell(db, product, quantity);
      setQuantity(1); // ready for the next customer
      await loadProduct(); // show the new stock
    } catch (error) {
      Alert.alert("Couldn't sell", String(error));
    }
  }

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
  const isSoldOut = product.stock === 0;
  const total = product.price * quantity;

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

      <Text style={styles.label}>Barcode</Text>
      <Text style={styles.barcode}>{product.barcode !== null ? product.barcode : "none"}</Text>

      {/* Quantity picker: –  3  + */}
      <View style={styles.quantityRow}>
        <Pressable style={styles.quantityButton} onPress={decreaseQuantity}>
          <Text style={styles.quantityButtonText}>–</Text>
        </Pressable>
        <Text style={styles.quantity}>{quantity}</Text>
        <Pressable style={styles.quantityButton} onPress={increaseQuantity}>
          <Text style={styles.quantityButtonText}>+</Text>
        </Pressable>
      </View>

      <Pressable
        style={isSoldOut ? styles.sellButtonDisabled : styles.sellButton}
        disabled={isSoldOut}
        onPress={handleSell}
      >
        <Text style={styles.editButtonText}>
          {isSoldOut ? "Out of stock" : `Sell ${quantity} · ₱${total.toFixed(2)}`}
        </Text>
      </Pressable>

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
  barcode: {
    fontSize: 16,
    color: "#333",
  },
  lowValue: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#d32f2f", // red
  },
  quantityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 32,
  },
  quantityButton: {
    width: 56,
    height: 56,
    borderRadius: 28, // half the width = a circle
    backgroundColor: "#eee",
    alignItems: "center",
    justifyContent: "center",
  },
  quantityButtonText: {
    fontSize: 28,
    fontWeight: "bold",
  },
  quantity: {
    fontSize: 32,
    fontWeight: "bold",
    minWidth: 80,
    textAlign: "center",
  },
  sellButton: {
    marginTop: 16,
    paddingVertical: 16,
    borderRadius: 8,
    backgroundColor: "#2e7d32", // green
    alignItems: "center",
  },
  sellButtonDisabled: {
    marginTop: 16,
    paddingVertical: 16,
    borderRadius: 8,
    backgroundColor: "#aaa", // grey
    alignItems: "center",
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

import { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";

// A "type" describes the shape of an object.
// Every product must have these five fields, with these kinds of values.
// It matches the `products` table in vault/06 Reference/Data Model.md.
type Product = {
  id: number;
  name: string;
  price: number; // selling price in pesos
  stock: number;
  lowStockLevel: number; // warn when stock is at or below this
};

// Fake products for now. Later these will come from SQLite.
// `Product[]` means "an array of Product objects".
const startingProducts: Product[] = [
  { id: 1, name: "Lucky Me Pancit Canton", price: 16, stock: 24, lowStockLevel: 6 },
  { id: 2, name: "Coke Mismo", price: 20, stock: 3, lowStockLevel: 6 },
  { id: 3, name: "Bear Brand Sachet", price: 12, stock: 40, lowStockLevel: 10 },
  { id: 4, name: "Skyflakes", price: 9, stock: 15, lowStockLevel: 5 },
  { id: 5, name: "Egg", price: 9, stock: 2, lowStockLevel: 6 },
  { id: 6, name: "Kopiko Brown Coffee", price: 8, stock: 30, lowStockLevel: 10 },
];

export default function Index() {
  // React remembers `products` between renders.
  // Calling setProducts(...) replaces it and re-draws the screen.
  const [products, setProducts] = useState<Product[]>(startingProducts);

  function sellOne(id: number) {
    // Build a NEW array: the sold product gets a copy with stock - 1,
    // every other product stays the same.
    const updated = products.map((product) => {
      if (product.id === id && product.stock > 0) {
        return { ...product, stock: product.stock - 1 };
      }
      return product;
    });
    setProducts(updated);
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Sari-Sari Inventory 🏪</Text>

      <FlatList
        data={products}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => {
          // true when this product is running out
          const isLow = item.stock <= item.lowStockLevel;
          const isSoldOut = item.stock === 0;

          return (
            <View style={styles.row}>
              <Text style={styles.name}>{item.name}</Text>
              <View style={styles.right}>
                <Text style={styles.price}>₱{item.price.toFixed(2)}</Text>
                <Text style={isLow ? styles.lowStock : styles.stock}>
                  {item.stock} left
                </Text>
              </View>
              <Pressable
                style={isSoldOut ? styles.sellButtonDisabled : styles.sellButton}
                disabled={isSoldOut}
                onPress={() => sellOne(item.id)}
              >
                <Text style={styles.sellButtonText}>
                  {isSoldOut ? "Out" : "Sell 1"}
                </Text>
              </Pressable>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 12,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
  },
  name: {
    fontSize: 16,
    flex: 1,
  },
  right: {
    alignItems: "flex-end",
  },
  price: {
    fontSize: 16,
    fontWeight: "bold",
  },
  stock: {
    fontSize: 14,
    color: "#555",
  },
  lowStock: {
    fontSize: 14,
    color: "#d32f2f", // red
    fontWeight: "bold",
  },
  sellButton: {
    marginLeft: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: "#2e7d32", // green
  },
  sellButtonDisabled: {
    marginLeft: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: "#aaa", // grey
  },
  sellButtonText: {
    color: "#fff",
    fontWeight: "bold",
  },
});

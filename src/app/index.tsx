import { useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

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

  // Which product's restock box is open. `null` means none is open.
  // `number | null` means "either a number or null".
  const [restockingId, setRestockingId] = useState<number | null>(null);
  // What's typed in the restock box. A TextInput always gives back text.
  const [restockText, setRestockText] = useState("");

  function openRestock(id: number) {
    setRestockingId(id);
    setRestockText("");
  }

  function closeRestock() {
    setRestockingId(null);
    setRestockText("");
  }

  function addStock(id: number) {
    // Turn the typed text into a whole number. "12" -> 12, "abc" -> NaN
    const quantity = parseInt(restockText, 10);

    if (isNaN(quantity) || quantity <= 0) {
      Alert.alert("Invalid quantity", "Type a number bigger than 0.");
      return;
    }

    const updated = products.map((product) => {
      if (product.id === id) {
        return { ...product, stock: product.stock + quantity };
      }
      return product;
    });
    setProducts(updated);
    closeRestock();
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
          const isRestocking = item.id === restockingId;

          return (
            <View style={styles.item}>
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
                  <Text style={styles.buttonText}>
                    {isSoldOut ? "Out" : "Sell 1"}
                  </Text>
                </Pressable>
                <Pressable
                  style={styles.restockButton}
                  onPress={() => openRestock(item.id)}
                >
                  <Text style={styles.buttonText}>+</Text>
                </Pressable>
              </View>

              {/* Only the product being restocked shows this box */}
              {isRestocking ? (
                <View style={styles.restockBox}>
                  <TextInput
                    style={styles.restockInput}
                    placeholder="How many arrived?"
                    keyboardType="number-pad"
                    autoFocus
                    value={restockText}
                    onChangeText={setRestockText}
                  />
                  <Pressable
                    style={styles.restockButton}
                    onPress={() => addStock(item.id)}
                  >
                    <Text style={styles.buttonText}>Add</Text>
                  </Pressable>
                  <Pressable style={styles.cancelButton} onPress={closeRestock}>
                    <Text style={styles.buttonText}>Cancel</Text>
                  </Pressable>
                </View>
              ) : null}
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
  item: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
  restockButton: {
    marginLeft: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: "#1565c0", // blue
  },
  cancelButton: {
    marginLeft: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: "#777", // dark grey
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
  },
  restockBox: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
  },
  restockInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#999",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 16,
  },
});

import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { Alert, FlatList, Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import Button from "@/components/Button";
import {
  getAllProducts,
  getRecentSale,
  getSalesTotals,
  Product,
  RecentSale,
  restock,
  sell,
  SalesTotals,
  undoSale,
} from "@/db";
import { photoUri } from "@/photos";
import { colors, formatPeso } from "@/theme";

// The main screen ("/"): what's used at the counter all day.
// Things used less often (backup, export, expenses, PIN...) are on the More screen.
export default function Index() {
  // The database opened by SQLiteProvider in _layout.tsx
  const db = useSQLiteContext();

  // React remembers `products` between renders.
  // Calling setProducts(...) replaces it and re-draws the screen.
  // It starts empty, then gets filled from the database.
  const [products, setProducts] = useState<Product[]>([]);
  // The newest sale from the last 5 minutes, for the Undo bar. null = no bar.
  const [recentSale, setRecentSale] = useState<RecentSale | null>(null);
  // Today's sales for the Today card (null while loading)
  const [today, setToday] = useState<SalesTotals | null>(null);

  // Read all products (and the recent sale, today's sales) from the database.
  // Called when the screen opens, and again after every sell or restock,
  // so the screen always matches what's saved.
  async function loadProducts() {
    try {
      const loaded = await getAllProducts(db);
      setProducts(loaded);
      const sale = await getRecentSale(db);
      setRecentSale(sale);
      const totals = await getSalesTotals(db, 1); // 1 day = today
      setToday(totals);
    } catch (error) {
      console.log("Couldn't load products:", error);
    }
  }

  // useFocusEffect runs EVERY time this screen comes into view: when the app
  // opens, and when you come back from another screen. useCallback makes React
  // keep the same function instead of making a new one each render.
  useFocusEffect(
    useCallback(() => {
      loadProducts();
    }, [])
  );

  // Ask first, so the Undo button itself can't be a wrong tap
  function confirmUndo(sale: RecentSale) {
    Alert.alert("Undo sale?", `${sale.quantity} × ${sale.productName} goes back into stock.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Undo", style: "destructive", onPress: () => handleUndo(sale) },
    ]);
  }

  async function handleUndo(sale: RecentSale) {
    try {
      await undoSale(db, sale);
      await loadProducts(); // the bar now shows the sale before it, or disappears
    } catch (error) {
      Alert.alert("Couldn't undo", String(error));
    }
  }

  async function handleSell(product: Product) {
    try {
      await sell(db, product, 1); // save to the database first...
      await loadProducts(); // ...then refresh the screen from it
    } catch (error) {
      Alert.alert("Couldn't sell", String(error));
    }
  }

  // Which product's restock box is open. `null` means none is open.
  const [restockingId, setRestockingId] = useState<number | null>(null);
  // What's typed in the restock box. A TextInput always gives back text.
  const [restockText, setRestockText] = useState("");
  // Optional new cost (puhunan) typed in the restock box
  const [restockCostText, setRestockCostText] = useState("");

  function openRestock(id: number) {
    setRestockingId(id);
    setRestockText("");
    setRestockCostText("");
  }

  function closeRestock() {
    setRestockingId(null);
    setRestockText("");
    setRestockCostText("");
  }

  async function handleAddStock(id: number) {
    // Turn the typed text into a whole number. "12" -> 12, "abc" -> NaN
    const quantity = parseInt(restockText, 10);
    if (isNaN(quantity) || quantity <= 0) {
      Alert.alert("Invalid quantity", "Type a number bigger than 0.");
      return;
    }

    // New cost is optional: empty = keep the old cost (undefined = "not given")
    let newCost: number | undefined = undefined;
    if (restockCostText.trim() !== "") {
      newCost = parseFloat(restockCostText);
      if (isNaN(newCost) || newCost < 0) {
        Alert.alert("Invalid cost", "Type the new cost (0 or more), or leave it empty.");
        return;
      }
    }

    try {
      await restock(db, id, quantity, newCost);
      await loadProducts();
      closeRestock();
    } catch (error) {
      Alert.alert("Couldn't restock", String(error));
    }
  }

  // What's typed in the search box
  const [search, setSearch] = useState("");

  // Only the products whose name contains the search text.
  // toLowerCase on both sides so "coke" finds "Coke Mismo".
  // An empty search keeps everything ("anything".includes("") is true).
  const searchText = search.trim().toLowerCase();
  const shownProducts = products.filter((product) => {
    return product.name.toLowerCase().includes(searchText);
  });

  // How many products are running low (ALL products, not just the search results)
  const lowStockProducts = products.filter((product) => {
    return product.trackStock && product.stock <= product.lowStockLevel;
  });
  const lowStockCount = lowStockProducts.length;

  return (
    <View style={styles.screen}>
      {/* Today card: tap for the full Sales Report */}
      {today !== null ? (
        <Pressable
          style={({ pressed }) => [styles.todayCard, pressed ? styles.pressed : null]}
          onPress={() => router.push("/today")}
        >
          <View>
            <Text style={styles.todayLabel}>TODAY</Text>
            <Text style={styles.todayPesos}>{formatPeso(today.pesos)}</Text>
          </View>
          <Text style={styles.todayItems}>{today.items} items sold ›</Text>
        </Pressable>
      ) : null}

      {/* The counter actions: big */}
      <View style={styles.buttonRow}>
        <Button
          title="Scan to sell"
          color="green"
          size="big"
          style={styles.flex2}
          onPress={() => router.push("/sell")}
        />
        <Button
          title="Utang"
          color="purple"
          size="big"
          style={styles.flex1}
          onPress={() => router.push("/customers")}
        />
      </View>

      {/* Everything else: small, outlined */}
      <View style={styles.buttonRow}>
        <Button title="+ Add" outline size="small" style={styles.flex1} onPress={() => router.push("/add")} />
        <Button
          title={`Low (${lowStockCount})`}
          color={lowStockCount > 0 ? "red" : "grey"}
          outline
          size="small"
          style={styles.flex1}
          onPress={() => router.push("/low-stock")}
        />
        <Button title="Scan" outline size="small" style={styles.flex1} onPress={() => router.push("/scan")} />
        <Button title="More" color="grey" outline size="small" style={styles.flex1} onPress={() => router.push("/more")} />
      </View>

      {/* Only shown when there's a sale from the last 5 minutes */}
      {recentSale !== null ? (
        <View style={styles.undoBar}>
          <Text style={styles.undoText}>
            Last sale: {recentSale.quantity} × {recentSale.productName}
          </Text>
          <Button title="Undo" color="grey" size="small" onPress={() => confirmUndo(recentSale)} />
        </View>
      ) : null}

      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search products…"
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
        />
        {/* The ✕ only shows when there's something to clear */}
        {search !== "" ? (
          <Pressable style={styles.clearButton} onPress={() => setSearch("")}>
            <Text style={styles.clearButtonText}>✕</Text>
          </Pressable>
        ) : null}
      </View>

      <FlatList
        data={shownProducts}
        keyExtractor={(item) => item.id.toString()}
        // Lets you tap Sell / + while the keyboard is open
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <Text style={styles.empty}>
            {search === "" ? "No products yet. Tap + Add." : `No product matches "${search}".`}
          </Text>
        }
        renderItem={({ item }) => {
          // Loose items (trackStock false) are never low or sold out
          const isLow = item.trackStock && item.stock <= item.lowStockLevel;
          const isSoldOut = item.trackStock && item.stock === 0;
          const isRestocking = item.id === restockingId;

          return (
            <View style={styles.item}>
              <View style={styles.row}>
                {/* Tap the photo/name/price to open the product's own screen */}
                <Pressable
                  style={styles.details}
                  onPress={() => router.push({ pathname: "/product/[id]", params: { id: item.id } })}
                >
                  {item.photo !== null ? (
                    <Image source={{ uri: photoUri(item.photo) }} style={styles.thumb} />
                  ) : (
                    // A grey box with the first letter, so every row lines up
                    <View style={styles.thumbEmpty}>
                      <Text style={styles.thumbLetter}>{item.name.charAt(0).toUpperCase()}</Text>
                    </View>
                  )}
                  <View style={styles.nameBox}>
                    <Text style={styles.name} numberOfLines={2}>
                      {item.name}
                    </Text>
                    <Text style={isLow ? styles.lowStock : styles.stock}>
                      {item.trackStock ? `${item.stock} left` : "loose"}
                    </Text>
                  </View>
                  <Text style={styles.price}>{formatPeso(item.price)}</Text>
                </Pressable>

                <Button
                  title={isSoldOut ? "Out" : "Sell 1"}
                  color="green"
                  disabled={isSoldOut}
                  style={styles.sellButton}
                  onPress={() => handleSell(item)}
                />
                {/* No restock for loose items: there's no stock number */}
                {item.trackStock ? (
                  <Button
                    title="+"
                    color="blue"
                    outline
                    style={styles.plusButton}
                    onPress={() => openRestock(item.id)}
                  />
                ) : null}
              </View>

              {/* Only the product being restocked shows this box */}
              {isRestocking ? (
                <View style={styles.restockBox}>
                  <TextInput
                    style={styles.restockInput}
                    placeholder="How many?"
                    keyboardType="number-pad"
                    autoFocus
                    value={restockText}
                    onChangeText={setRestockText}
                  />
                  {/* Optional: only if the supplier's price changed */}
                  <TextInput
                    style={[styles.restockInput, styles.gapLeft]}
                    // Shows the current cost as a hint; type only if it changed
                    placeholder={item.cost !== null ? `cost ${item.cost}` : "cost ₱"}
                    keyboardType="decimal-pad"
                    value={restockCostText}
                    onChangeText={setRestockCostText}
                  />
                  <Button title="Add" color="blue" size="small" style={styles.gapLeft} onPress={() => handleAddStock(item.id)} />
                  <Button title="✕" color="grey" outline size="small" style={styles.gapLeft} onPress={closeRestock} />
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
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  pressed: {
    opacity: 0.7,
  },
  todayCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.greenBg,
    marginBottom: 10,
  },
  todayLabel: {
    fontSize: 12,
    fontWeight: "bold",
    color: colors.green,
    letterSpacing: 1,
  },
  todayPesos: {
    fontSize: 26,
    fontWeight: "bold",
    color: colors.green,
  },
  todayItems: {
    fontSize: 14,
    color: colors.textSoft,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 8, // space between the buttons
    marginBottom: 8,
  },
  flex1: {
    flex: 1,
  },
  flex2: {
    flex: 2, // twice as wide as a flex: 1 button
  },
  undoBar: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderRadius: 10,
    backgroundColor: colors.yellowBg,
    marginBottom: 8,
  },
  undoText: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.text,
  },
  clearButton: {
    marginLeft: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  clearButtonText: {
    fontSize: 18,
    color: colors.textMuted,
  },
  empty: {
    fontSize: 16,
    textAlign: "center",
    marginTop: 40,
    color: colors.textSoft,
  },
  item: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.dividerLight,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  details: {
    flex: 1, // take all the space the buttons don't use
    flexDirection: "row",
    alignItems: "center",
  },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
    marginRight: 10,
  },
  thumbEmpty: {
    width: 44,
    height: 44,
    borderRadius: 8,
    marginRight: 10,
    backgroundColor: colors.greyBg,
    alignItems: "center",
    justifyContent: "center",
  },
  thumbLetter: {
    fontSize: 18,
    fontWeight: "bold",
    color: colors.textMuted,
  },
  nameBox: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    color: colors.text,
  },
  stock: {
    fontSize: 13,
    color: colors.textMuted,
  },
  lowStock: {
    fontSize: 13,
    color: colors.red,
    fontWeight: "bold",
  },
  price: {
    fontSize: 16,
    fontWeight: "bold",
    color: colors.text,
    marginLeft: 8,
  },
  sellButton: {
    marginLeft: 10,
    minWidth: 72,
  },
  plusButton: {
    marginLeft: 6,
    minWidth: 44,
  },
  restockBox: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
  },
  restockInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 16,
  },
  gapLeft: {
    marginLeft: 8,
  },
});

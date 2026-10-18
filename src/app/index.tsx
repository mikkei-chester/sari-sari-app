import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { backUpDatabase, pickBackupFile, restoreDatabase } from "@/backup";
import { exportDailySummaryCsv, exportProductsCsv, exportSalesCsv } from "@/export";
import { usePinGate } from "@/components/PinGate";
import { photoUri } from "@/photos";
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
import { colors, formatPeso } from "@/theme";

export default function Index() {
  // The database opened by SQLiteProvider in _layout.tsx
  const db = useSQLiteContext();
  // Owner PIN: askPin(action) asks for the PIN first, if one is set
  const { askPin, pinModal } = usePinGate();

  // React remembers `products` between renders.
  // Calling setProducts(...) replaces it and re-draws the screen.
  // It starts empty, then gets filled from the database.
  const [products, setProducts] = useState<Product[]>([]);
  // The newest sale from the last 5 minutes, for the Undo bar. null = no bar.
  const [recentSale, setRecentSale] = useState<RecentSale | null>(null);
  // Today's sales total for the line under the title (null while loading)
  const [today, setToday] = useState<SalesTotals | null>(null);

  // Read all products (and the recent sale) from the database and show them.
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

  async function handleBackup() {
    try {
      await backUpDatabase(db);
    } catch (error) {
      Alert.alert("Couldn't back up", String(error));
    }
  }

  // Export: ask which list, then share it as a spreadsheet (CSV) file
  // Android shows at most 3 buttons in a popup, so there's no Cancel button:
  // `cancelable: true` lets you close it by tapping outside instead.
  function chooseExport() {
    Alert.alert(
      "Export to spreadsheet",
      "Which list do you want? (Tap outside to cancel.)",
      [
        { text: "Products", onPress: () => runExport("products") },
        { text: "Sales", onPress: () => runExport("sales") },
        { text: "Daily summary", onPress: () => runExport("daily") },
      ],
      { cancelable: true }
    );
  }

  async function runExport(which: "products" | "sales" | "daily") {
    try {
      if (which === "products") {
        await exportProductsCsv(db);
      } else if (which === "sales") {
        await exportSalesCsv(db);
      } else {
        await exportDailySummaryCsv(db);
      }
    } catch (error) {
      Alert.alert("Couldn't export", String(error));
    }
  }

  // Restore: pick a file → strong warning → replace everything
  async function handleRestore() {
    try {
      const uri = await pickBackupFile();
      if (uri === null) {
        return; // cancelled the file picker
      }
      confirmRestore(uri);
    } catch (error) {
      Alert.alert("Couldn't open the file", String(error));
    }
  }

  function confirmRestore(uri: string) {
    Alert.alert(
      "Replace ALL data?",
      "This REPLACES every product, sale and utang in the app with the backup " +
        "from that file. Anything added since that backup is lost. " +
        "Back up the current data first?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Back up first",
          // Make a backup, then show this same question again
          onPress: async () => {
            await handleBackup();
            confirmRestore(uri);
          },
        },
        { text: "Replace", style: "destructive", onPress: () => doRestore(uri) },
      ]
    );
  }

  async function doRestore(uri: string) {
    try {
      await restoreDatabase(db, uri);
      await loadProducts(); // show the restored data
      Alert.alert("Restored", "The app now has the data from the backup.");
    } catch (error) {
      // Show just the message (e.g. "This file isn't a Sari-Sari backup...")
      const message = error instanceof Error ? error.message : String(error);
      Alert.alert("Couldn't restore", message);
    }
  }

  // Ask first, so the Undo button itself can't be a wrong tap
  function confirmUndo(sale: RecentSale) {
    Alert.alert(
      "Undo sale?",
      `${sale.quantity} × ${sale.productName} goes back into stock.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Undo", style: "destructive", onPress: () => handleUndo(sale) },
      ]
    );
  }

  async function handleUndo(sale: RecentSale) {
    try {
      await undoSale(db, sale);
      await loadProducts(); // the bar now shows the sale before it, or disappears
    } catch (error) {
      Alert.alert("Couldn't undo", String(error));
    }
  }

  // useFocusEffect is like useEffect, but it runs EVERY time this screen
  // comes into view: when the app opens, and when you come back from
  // the Add Product screen. That way new products show up right away.
  // Expo Router wants the function wrapped in useCallback, which makes
  // React keep the same function instead of making a new one each render.
  useFocusEffect(
    useCallback(() => {
      loadProducts();
    }, [])
  );

  async function handleSell(product: Product) {
    try {
      await sell(db, product, 1); // save to the database first...
      await loadProducts(); // ...then refresh the screen from it
    } catch (error) {
      Alert.alert("Couldn't sell", String(error));
    }
  }

  // Which product's restock box is open. `null` means none is open.
  // `number | null` means "either a number or null".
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

  // How many products are running low, for the button label.
  // (Counts ALL products, not just the ones the search shows.)
  // .filter keeps only the items where the check is true.
  const lowStockProducts = products.filter((product) => {
    return product.trackStock && product.stock <= product.lowStockLevel;
  });
  const lowStockCount = lowStockProducts.length;

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Sari-Sari Inventory 🏪</Text>

      {/* Today's total. Tap for the full report. */}
      {today !== null ? (
        <Pressable onPress={() => router.push("/today")}>
          <Text style={styles.todayLine}>
            Today: {formatPeso(today.pesos)} · {today.items} items ›
          </Text>
        </Pressable>
      ) : null}

      {/* router.push opens another screen on top. "/add" = src/app/add.tsx */}
      <View style={styles.topButtons}>
        <Pressable style={styles.addButton} onPress={() => router.push("/add")}>
          <Text style={styles.buttonText}>+ Add Product</Text>
        </Pressable>
        <Pressable
          style={styles.lowStockButton}
          onPress={() => router.push("/low-stock")}
        >
          <Text style={styles.buttonText}>Low Stock ({lowStockCount})</Text>
        </Pressable>
        <Pressable style={styles.scanButton} onPress={() => router.push("/scan")}>
          <Text style={styles.buttonText}>Scan</Text>
        </Pressable>
      </View>

      <View style={styles.topButtons}>
        {/* The main counter action: every scan sells 1 */}
        <Pressable style={styles.sellScanButton} onPress={() => router.push("/sell")}>
          <Text style={styles.sellScanText}>Scan to sell</Text>
        </Pressable>
        <Pressable style={styles.utangButton} onPress={() => router.push("/customers")}>
          <Text style={styles.sellScanText}>Utang</Text>
        </Pressable>
      </View>

      {/* Only shown when there's a sale from the last 5 minutes */}
      {recentSale !== null ? (
        <View style={styles.undoBar}>
          <Text style={styles.undoText}>
            Last sale: {recentSale.quantity} × {recentSale.productName}
          </Text>
          <Pressable style={styles.undoButton} onPress={() => confirmUndo(recentSale)}>
            <Text style={styles.buttonText}>Undo</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search products…"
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
            {search === "" ? "No products yet." : `No product matches "${search}".`}
          </Text>
        }
        // Shown once, after the last row
        ListFooterComponent={
          <View style={styles.footer}>
            <Pressable style={styles.footerLink} onPress={() => router.push("/removed")}>
              <Text style={styles.footerLinkText}>Removed products</Text>
            </Pressable>
            <Pressable style={styles.footerLink} onPress={handleBackup}>
              <Text style={styles.footerLinkText}>Back up data</Text>
            </Pressable>
            <Pressable style={styles.footerLink} onPress={() => askPin(handleRestore)}>
              <Text style={styles.footerLinkText}>Restore backup</Text>
            </Pressable>
            <Pressable style={styles.footerLink} onPress={chooseExport}>
              <Text style={styles.footerLinkText}>Export to spreadsheet</Text>
            </Pressable>
            <Pressable style={styles.footerLink} onPress={() => router.push("/pin")}>
              <Text style={styles.footerLinkText}>Owner PIN</Text>
            </Pressable>
          </View>
        }
        renderItem={({ item }) => {
          // Loose items (trackStock false) are never low or sold out
          const isLow = item.trackStock && item.stock <= item.lowStockLevel;
          const isSoldOut = item.trackStock && item.stock === 0;
          const isRestocking = item.id === restockingId;

          return (
            <View style={styles.item}>
              <View style={styles.row}>
                {/* Tap the name/price area to open the product's own screen */}
                <Pressable
                  style={styles.details}
                  onPress={() =>
                    router.push({
                      pathname: "/product/[id]",
                      params: { id: item.id },
                    })
                  }
                >
                  {/* Small photo, only if the product has one */}
                  {item.photo !== null ? (
                    <Image source={{ uri: photoUri(item.photo) }} style={styles.thumb} />
                  ) : null}
                  <Text style={styles.name}>{item.name}</Text>
                  <View style={styles.right}>
                    <Text style={styles.price}>{formatPeso(item.price)}</Text>
                    <Text style={isLow ? styles.lowStock : styles.stock}>
                      {item.trackStock ? `${item.stock} left` : "loose"}
                    </Text>
                  </View>
                </Pressable>
                <Pressable
                  style={isSoldOut ? styles.sellButtonDisabled : styles.sellButton}
                  disabled={isSoldOut}
                  onPress={() => handleSell(item)}
                >
                  <Text style={styles.buttonText}>
                    {isSoldOut ? "Out" : "Sell 1"}
                  </Text>
                </Pressable>
                {/* No restock for loose items: there's no stock number */}
                {item.trackStock ? (
                  <Pressable
                    style={styles.restockButton}
                    onPress={() => openRestock(item.id)}
                  >
                    <Text style={styles.buttonText}>+</Text>
                  </Pressable>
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
                    style={[styles.restockInput, styles.restockCostInput]}
                    // Shows the current cost as a hint; type only if it changed
                    placeholder={item.cost !== null ? `cost ${item.cost}` : "cost ₱"}
                    keyboardType="decimal-pad"
                    value={restockCostText}
                    onChangeText={setRestockCostText}
                  />
                  <Pressable
                    style={styles.restockButton}
                    onPress={() => handleAddStock(item.id)}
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
      {pinModal}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 16,
  },
  todayLine: {
    fontSize: 16,
    color: colors.green,
    fontWeight: "bold",
    marginBottom: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 2, // the Today line sits right under it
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
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 16,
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
  undoBar: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderRadius: 8,
    backgroundColor: colors.yellowBg,
    marginBottom: 8,
  },
  undoText: {
    flex: 1,
    fontSize: 14,
  },
  undoButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: colors.textMuted,
  },
  footer: {
    flexDirection: "row",
    flexWrap: "wrap", // go to a second line if the links don't fit
    justifyContent: "space-evenly",
  },
  footerLink: {
    paddingVertical: 20,
    paddingHorizontal: 12,
    alignItems: "center",
  },
  footerLinkText: {
    color: colors.textMuted,
    textDecorationLine: "underline",
  },
  topButtons: {
    flexDirection: "row",
    marginBottom: 8,
  },
  addButton: {
    flex: 1, // share the row equally with the Low Stock button
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: colors.green,
    alignItems: "center",
    marginRight: 8,
  },
  lowStockButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: colors.red,
    alignItems: "center",
  },
  sellScanButton: {
    flex: 2, // twice as wide as the Utang button
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: colors.green,
    alignItems: "center",
  },
  utangButton: {
    flex: 1,
    marginLeft: 8,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: colors.purple,
    alignItems: "center",
  },
  sellScanText: {
    color: colors.white,
    fontWeight: "bold",
    fontSize: 18,
  },
  scanButton: {
    marginLeft: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: colors.blue,
    alignItems: "center",
  },
  item: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  thumb: {
    width: 40,
    height: 40,
    borderRadius: 6,
    marginRight: 8,
  },
  details: {
    flex: 1, // take all the space the buttons don't use
    flexDirection: "row",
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
    color: colors.textSoft,
  },
  lowStock: {
    fontSize: 14,
    color: colors.red,
    fontWeight: "bold",
  },
  sellButton: {
    marginLeft: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: colors.green,
  },
  sellButtonDisabled: {
    marginLeft: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: colors.disabled,
  },
  restockButton: {
    marginLeft: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: colors.blue,
  },
  cancelButton: {
    marginLeft: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: colors.textMuted,
  },
  buttonText: {
    color: colors.white,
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
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 16,
  },
  restockCostInput: {
    marginLeft: 8,
  },
});

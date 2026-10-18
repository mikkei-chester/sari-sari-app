import Ionicons from "@expo/vector-icons/Ionicons";
import { router, Stack, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { Alert, FlatList, Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import Button, { IconName } from "@/components/Button";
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
import { cardShadow, colors, formatPeso, radius } from "@/theme";

// One of the 4 big action tiles: an icon in a colored circle, a title, a hint
type TileProps = {
  icon: IconName;
  title: string;
  hint: string;
  color: string; // the icon's color
  background: string; // the circle's color
  onPress: () => void;
};

function Tile(props: TileProps) {
  return (
    <Pressable
      style={({ pressed }) => [styles.tile, pressed ? styles.pressed : null]}
      onPress={props.onPress}
    >
      <View style={[styles.tileIcon, { backgroundColor: props.background }]}>
        <Ionicons name={props.icon} size={24} color={props.color} />
      </View>
      <Text style={styles.tileTitle}>{props.title}</Text>
      <Text style={[styles.tileHint, { color: props.color }]}>{props.hint}</Text>
    </Pressable>
  );
}

// Which products the list shows (the chips above the list)
type Filter = "all" | "low" | "loose";

// The main screen ("/"): what's used at the counter all day.
// Things used less often are on the More screen (⋯ at the top right).
export default function Index() {
  // The database opened by SQLiteProvider in _layout.tsx
  const db = useSQLiteContext();

  // React remembers `products` between renders.
  // Calling setProducts(...) replaces it and re-draws the screen.
  const [products, setProducts] = useState<Product[]>([]);
  // The newest sale from the last 5 minutes, for the Undo bar. null = no bar.
  const [recentSale, setRecentSale] = useState<RecentSale | null>(null);
  // Today's numbers for the Today card (null while loading)
  const [today, setToday] = useState<SalesTotals | null>(null);
  // What's typed in the search box, and which chip is chosen
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  // Read all products (and the recent sale, today's numbers) from the database.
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

  // Low and loose products (counted from ALL products, for the tiles and chips)
  const lowProducts = products.filter((product) => {
    return product.trackStock && product.stock <= product.lowStockLevel;
  });
  const looseProducts = products.filter((product) => !product.trackStock);

  // What the list shows: first the chip, then the search text.
  // toLowerCase on both sides so "coke" finds "Coke Mismo".
  let chipProducts = products;
  if (filter === "low") {
    chipProducts = lowProducts;
  } else if (filter === "loose") {
    chipProducts = looseProducts;
  }
  const searchText = search.trim().toLowerCase();
  const shownProducts = chipProducts.filter((product) => {
    return product.name.toLowerCase().includes(searchText);
  });

  // e.g. "Sunday, Oct 18"
  const todayText = new Date().toLocaleDateString("en-PH", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  // Everything above the product list. It goes in the FlatList's
  // ListHeaderComponent, so the whole screen scrolls together.
  const header = (
    <View>
      {/* Search, with a scan button inside (like the reference pictures) */}
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={20} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search products…"
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
        />
        {search !== "" ? (
          <Pressable style={styles.clearButton} onPress={() => setSearch("")}>
            <Ionicons name="close-circle" size={20} color={colors.textMuted} />
          </Pressable>
        ) : null}
        <Pressable style={styles.scanCircle} onPress={() => router.push("/scan")}>
          <Ionicons name="scan-outline" size={20} color={colors.white} />
        </Pressable>
      </View>

      {/* Today card: tap for the full Sales Report */}
      {today !== null ? (
        <Pressable
          style={({ pressed }) => [styles.todayCard, pressed ? styles.pressed : null]}
          onPress={() => router.push("/today")}
        >
          <View style={styles.todayTop}>
            <Text style={styles.todayLabel}>Today · {todayText}</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.white} />
          </View>
          <Text style={styles.todayPesos}>{formatPeso(today.pesos)}</Text>
          <Text style={styles.todaySub}>sales</Text>
          <View style={styles.todayTiles}>
            <View style={styles.todayTile}>
              <Text style={styles.todayTileLabel}>Items sold</Text>
              <Text style={styles.todayTileValue}>{today.items}</Text>
            </View>
            <View style={styles.todayTile}>
              <Text style={styles.todayTileLabel}>Cash in drawer</Text>
              <Text style={styles.todayTileValue}>{formatPeso(today.cashExpected)}</Text>
            </View>
          </View>
        </Pressable>
      ) : null}

      {/* Only shown when there's a sale from the last 5 minutes */}
      {recentSale !== null ? (
        <View style={styles.undoBar}>
          <Ionicons name="time-outline" size={18} color={colors.orange} />
          <Text style={styles.undoText} numberOfLines={1}>
            Last sale: {recentSale.quantity} × {recentSale.productName}
          </Text>
          <Button title="Undo" color="orange" outline size="small" onPress={() => confirmUndo(recentSale)} />
        </View>
      ) : null}

      {/* The 4 main actions, 2 by 2 */}
      <View style={styles.tileRow}>
        <Tile
          icon="barcode-outline"
          title="Scan to sell"
          hint="each scan sells 1"
          color={colors.green}
          background={colors.greenBg}
          onPress={() => router.push("/sell")}
        />
        <Tile
          icon="people-outline"
          title="Utang"
          hint="customers & payments"
          color={colors.purple}
          background={colors.purpleBg}
          onPress={() => router.push("/customers")}
        />
      </View>
      <View style={styles.tileRow}>
        <Tile
          icon="add-circle-outline"
          title="Add product"
          hint="new item"
          color={colors.blue}
          background={colors.blueBg}
          onPress={() => router.push("/add")}
        />
        <Tile
          icon="alert-circle-outline"
          title="Low stock"
          hint={lowProducts.length === 0 ? "all good" : `${lowProducts.length} to buy`}
          color={lowProducts.length === 0 ? colors.green : colors.red}
          background={lowProducts.length === 0 ? colors.greenBg : colors.redBg}
          onPress={() => router.push("/low-stock")}
        />
      </View>

      {/* Products title + filter chips */}
      <Text style={styles.sectionTitle}>Products</Text>
      <View style={styles.chipRow}>
        <Chip label={`All ${products.length}`} active={filter === "all"} onPress={() => setFilter("all")} />
        <Chip label={`Low ${lowProducts.length}`} active={filter === "low"} onPress={() => setFilter("low")} />
        <Chip
          label={`Loose ${looseProducts.length}`}
          active={filter === "loose"}
          onPress={() => setFilter("loose")}
        />
      </View>
    </View>
  );

  return (
    <View style={styles.screen}>
      {/* The ⋯ button at the top right opens the More screen */}
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable onPress={() => router.push("/more")} hitSlop={10}>
              <Ionicons name="ellipsis-horizontal-circle-outline" size={28} color={colors.green} />
            </Pressable>
          ),
        }}
      />

      <FlatList
        data={shownProducts}
        keyExtractor={(item) => item.id.toString()}
        ListHeaderComponent={header}
        contentContainerStyle={styles.content}
        // Lets you tap Sell / + while the keyboard is open
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <Text style={styles.empty}>
            {products.length === 0
              ? "No products yet. Tap Add product."
              : search !== ""
                ? `No product matches "${search}".`
                : "Nothing here."}
          </Text>
        }
        renderItem={({ item }) => {
          // Loose items (trackStock false) are never low or sold out
          const isLow = item.trackStock && item.stock <= item.lowStockLevel;
          const isSoldOut = item.trackStock && item.stock === 0;
          const isRestocking = item.id === restockingId;

          return (
            <View style={styles.card}>
              <View style={styles.row}>
                {/* Tap the photo/name/price to open the product's own screen */}
                <Pressable
                  style={styles.details}
                  onPress={() => router.push({ pathname: "/product/[id]", params: { id: item.id } })}
                >
                  {item.photo !== null ? (
                    <Image source={{ uri: photoUri(item.photo) }} style={styles.thumb} />
                  ) : (
                    // A soft box with the first letter, so every row lines up
                    <View style={styles.thumbEmpty}>
                      <Text style={styles.thumbLetter}>{item.name.charAt(0).toUpperCase()}</Text>
                    </View>
                  )}
                  <View style={styles.nameBox}>
                    <Text style={styles.name} numberOfLines={2}>
                      {item.name}
                    </Text>
                    <View style={styles.infoRow}>
                      <Text style={styles.price}>{formatPeso(item.price)}</Text>
                      {/* A colored pill for the stock, like "Low Stock" in the references */}
                      {!item.trackStock ? (
                        <Pill text="loose" color={colors.textSoft} background={colors.greyBg} />
                      ) : isSoldOut ? (
                        <Pill text="out" color={colors.red} background={colors.redBg} />
                      ) : isLow ? (
                        <Pill text={`${item.stock} left`} color={colors.red} background={colors.redBg} />
                      ) : (
                        <Pill text={`${item.stock} left`} color={colors.green} background={colors.greenBg} />
                      )}
                    </View>
                  </View>
                </Pressable>

                {/* No restock for loose items: there's no stock number */}
                {item.trackStock ? (
                  <Button
                    title=""
                    icon="add"
                    color="blue"
                    outline
                    size="small"
                    style={styles.plusButton}
                    onPress={() => openRestock(item.id)}
                  />
                ) : null}
                <Button
                  title={isSoldOut ? "Out" : "Sell"}
                  color="green"
                  disabled={isSoldOut}
                  style={styles.sellButton}
                  onPress={() => handleSell(item)}
                />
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
                  <Button title="" icon="close" color="grey" outline size="small" style={styles.gapLeft} onPress={closeRestock} />
                </View>
              ) : null}
            </View>
          );
        }}
      />
    </View>
  );
}

// A filter chip: filled green when chosen
type ChipProps = {
  label: string;
  active: boolean;
  onPress: () => void;
};

function Chip(props: ChipProps) {
  return (
    <Pressable style={[styles.chip, props.active ? styles.chipActive : null]} onPress={props.onPress}>
      <Text style={[styles.chipText, props.active ? styles.chipTextActive : null]}>{props.label}</Text>
    </Pressable>
  );
}

// A small colored label, e.g. "5 left" or "loose"
type PillProps = {
  text: string;
  color: string;
  background: string;
};

function Pill(props: PillProps) {
  return (
    <View style={[styles.pill, { backgroundColor: props.background }]}>
      <Text style={[styles.pillText, { color: props.color }]}>{props.text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingTop: 4,
    paddingBottom: 40,
  },
  pressed: {
    opacity: 0.7,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 14,
    paddingRight: 6,
    borderRadius: radius.large,
    backgroundColor: colors.card,
    marginBottom: 12,
    ...cardShadow, // `...` copies all the shadow settings in here
  },
  searchInput: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
  },
  clearButton: {
    padding: 6,
  },
  scanCircle: {
    width: 40,
    height: 40,
    borderRadius: 20, // half the width = a circle
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 6,
  },
  todayCard: {
    padding: 16,
    borderRadius: radius.large,
    backgroundColor: colors.green,
    marginBottom: 12,
  },
  todayTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  todayLabel: {
    fontSize: 14,
    color: colors.white,
    opacity: 0.9,
  },
  todayPesos: {
    fontSize: 34,
    fontWeight: "bold",
    color: colors.white,
    marginTop: 4,
  },
  todaySub: {
    fontSize: 13,
    color: colors.white,
    opacity: 0.8,
  },
  todayTiles: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  todayTile: {
    flex: 1,
    padding: 10,
    borderRadius: radius.medium,
    backgroundColor: "rgba(255, 255, 255, 0.15)", // white, mostly see-through
  },
  todayTileLabel: {
    fontSize: 12,
    color: colors.white,
    opacity: 0.85,
  },
  todayTileValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: colors.yellow,
    marginTop: 2,
  },
  undoBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: radius.medium,
    backgroundColor: colors.yellowBg,
    marginBottom: 12,
  },
  undoText: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
  },
  tileRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 10,
  },
  tile: {
    flex: 1,
    padding: 14,
    borderRadius: radius.large,
    backgroundColor: colors.card,
    ...cardShadow,
  },
  tileIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  tileTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: colors.text,
  },
  tileHint: {
    fontSize: 13,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: colors.text,
    marginTop: 8,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
  },
  chip: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 999, // very round = pill shape
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipActive: {
    backgroundColor: colors.green,
    borderColor: colors.green,
  },
  chipText: {
    fontSize: 14,
    color: colors.textSoft,
    fontWeight: "bold",
  },
  chipTextActive: {
    color: colors.white,
  },
  empty: {
    fontSize: 16,
    textAlign: "center",
    marginTop: 30,
    color: colors.textSoft,
  },
  card: {
    padding: 12,
    borderRadius: radius.medium,
    backgroundColor: colors.card,
    marginBottom: 8,
    ...cardShadow,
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
    width: 48,
    height: 48,
    borderRadius: radius.small,
    marginRight: 12,
  },
  thumbEmpty: {
    width: 48,
    height: 48,
    borderRadius: radius.small,
    marginRight: 12,
    backgroundColor: colors.greenBg,
    alignItems: "center",
    justifyContent: "center",
  },
  thumbLetter: {
    fontSize: 20,
    fontWeight: "bold",
    color: colors.green,
  },
  nameBox: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: "bold",
    color: colors.text,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  price: {
    fontSize: 15,
    color: colors.textSoft,
  },
  pill: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 999,
  },
  pillText: {
    fontSize: 12,
    fontWeight: "bold",
  },
  plusButton: {
    marginLeft: 8,
    width: 40,
    paddingHorizontal: 0,
  },
  sellButton: {
    marginLeft: 8,
    minWidth: 68,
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
    borderRadius: radius.small,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 16,
    backgroundColor: colors.white,
  },
  gapLeft: {
    marginLeft: 8,
  },
});

import Ionicons from "@expo/vector-icons/Ionicons";
import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import Button, { IconName } from "@/components/Button";
import KeyboardSafe from "@/components/KeyboardSafe";
import {
  getAllProducts,
  getRecentSale,
  getSalesTotals,
  getUsedCategories,
  getSetting,
  Product,
  RecentSale,
  restock,
  sell,
  SalesTotals,
  setSetting,
  undoSale,
} from "@/db";
import { photoUri } from "@/photos";
import { cardShadow, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// One of the 4 action tiles: an icon in a colored circle and a short title
type TileProps = {
  icon: IconName;
  title: string;
  color: string; // the icon's color
  background: string; // the circle's color
  onPress: () => void;
};

function Tile(props: TileProps) {
  const styles = useStyles(makeStyles);
  return (
    <Pressable
      style={({ pressed }) => [styles.tile, pressed ? styles.pressed : null]}
      onPress={props.onPress}
    >
      <View style={[styles.tileIcon, { backgroundColor: props.background }]}>
        <Ionicons name={props.icon} size={22} color={props.color} />
      </View>
      <Text style={[styles.tileTitle, { color: props.color }]} numberOfLines={1}>
        {props.title}
      </Text>
    </Pressable>
  );
}

// Which products the list shows (the chips above the list)
type Filter = "all" | "low" | "loose";

// The main screen ("/"): what's used at the counter all day.
// Sell (the round Scan button), Utang, Report and More are in the tab bar.
export default function Index() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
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
  // The 👁 on the Today card: true = show "₱ •••••" instead of the amounts.
  // Saved in the settings table, so the app remembers it.
  const [hideMoney, setHideMoney] = useState(false);
  // Categories that products use (for the chips), and the chosen one (null = all)
  const [categories, setCategories] = useState<string[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);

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
      setCategories(await getUsedCategories(db));
      const hidden = await getSetting(db, "hide_money");
      setHideMoney(hidden === "1");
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

  async function toggleHideMoney() {
    const newValue = !hideMoney;
    setHideMoney(newValue);
    try {
      await setSetting(db, "hide_money", newValue ? "1" : "0");
    } catch (error) {
      console.log("Couldn't save the setting:", error);
    }
  }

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

  // A "ref" to the product list, so code can tell it to scroll
  const listRef = useRef<FlatList<Product>>(null);

  // index = the row's position in the list. The row is scrolled near the top,
  // so the keyboard (which opens at the bottom) can't cover the restock box.
  function openRestock(id: number, index: number) {
    setRestockingId(id);
    setRestockText("");
    setRestockCostText("");
    // Wait a moment so the box exists and the keyboard starts opening, then scroll
    setTimeout(() => {
      listRef.current?.scrollToIndex({ index: index, viewPosition: 0.1, animated: true });
    }, 250);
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
  // ★ products for the Quick sell row
  const favorites = products.filter((product) => product.favorite);

  // What the list shows: first the chip, then the search text.
  // While searching, look in ALL products (ignore the chip), so nothing is missed.
  // toLowerCase on both sides so "coke" finds "Coke Mismo".
  const searchText = search.trim().toLowerCase();
  const isSearching = searchText !== "";
  let chipProducts = products;
  if (isSearching) {
    chipProducts = products;
  } else if (filter === "low") {
    chipProducts = lowProducts;
  } else if (filter === "loose") {
    chipProducts = looseProducts;
  }
  // Then the category chip (not while searching), then the search text
  const shownProducts = chipProducts.filter((product) => {
    if (!isSearching && categoryFilter !== null && product.category !== categoryFilter) {
      return false;
    }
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

      {/* While searching, only the results show (right under the search bar).
          Otherwise: Today card, undo bar, tiles and chips. */}
      {isSearching ? (
        <Text style={styles.resultsTitle}>
          {shownProducts.length} result{shownProducts.length === 1 ? "" : "s"}
        </Text>
      ) : (
        <>
          {/* Today card, like GCash's balance card: the 👁 hides the money
              (handy when customers can see the screen) */}
          {today !== null ? (
            <View style={styles.todayCard}>
              <View style={styles.flex1}>
                <View style={styles.todayLabelRow}>
                  <Text style={styles.todayLabel}>TODAY'S SALES · {todayText}</Text>
                  <Pressable onPress={toggleHideMoney} hitSlop={10}>
                    <Ionicons
                      name={hideMoney ? "eye-off-outline" : "eye-outline"}
                      size={18}
                      color={colors.white}
                    />
                  </Pressable>
                </View>
                <Text style={styles.todayPesos}>{hideMoney ? "₱ •••••" : formatPeso(today.pesos)}</Text>
                <Text style={styles.todaySmall}>
                  {today.items} items · cash{" "}
                  <Text style={styles.todayCash}>
                    {hideMoney ? "•••" : formatPeso(today.cashExpected)}
                  </Text>
                </Text>
              </View>
              {/* A white pill button, like GCash's "Cash In" */}
              <Pressable
                style={({ pressed }) => [styles.reportPill, pressed ? styles.pressed : null]}
                onPress={() => router.push("/today")}
              >
                <Ionicons name="stats-chart" size={14} color={colors.green} />
                <Text style={styles.reportPillText}>Report</Text>
              </Pressable>
            </View>
          ) : null}

          {/* Quick sell: the ★ products, one tap = sell 1 (long press = open it) */}
          {favorites.length > 0 ? (
            <>
              <Text style={styles.rowTitle}>Quick sell</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.quickRow}
              >
                {favorites.map((item) => {
                  const soldOut = item.trackStock && item.stock === 0;
                  return (
                    <Pressable
                      key={item.id}
                      disabled={soldOut}
                      style={({ pressed }) => [
                        styles.quickCard,
                        soldOut ? styles.quickSoldOut : null,
                        pressed ? styles.pressed : null,
                      ]}
                      onPress={() => handleSell(item)}
                      onLongPress={() =>
                        router.push({ pathname: "/product/[id]", params: { id: item.id } })
                      }
                    >
                      {item.photo !== null ? (
                        <Image source={{ uri: photoUri(item.photo) }} style={styles.quickThumb} />
                      ) : (
                        <View style={[styles.thumbEmpty, styles.quickThumb]}>
                          <Text style={styles.thumbLetter}>{item.name.charAt(0).toUpperCase()}</Text>
                        </View>
                      )}
                      <Text style={styles.quickName} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.quickPrice}>{soldOut ? "out" : formatPeso(item.price)}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </>
          ) : null}

          {/* Only shown when there's a sale from the last 5 minutes */}
          {recentSale !== null ? (
            <View style={styles.undoBar}>
              <Ionicons name="time-outline" size={16} color={colors.orange} />
              <Text style={styles.undoText} numberOfLines={1}>
                {recentSale.quantity} × {recentSale.productName}
              </Text>
              <Button title="Undo" color="orange" outline size="small" onPress={() => confirmUndo(recentSale)} />
            </View>
          ) : null}

          {/* 4 more actions: an icon grid in one card, like GCash's services */}
          <View style={styles.tileRow}>
            <Tile
              icon="add-circle-outline"
              title="Add"
              color={colors.blue}
              background={colors.blueBg}
              onPress={() => router.push("/add")}
            />
            <Tile
              icon="alert-circle-outline"
              title={lowProducts.length === 0 ? "Low" : `Low ${lowProducts.length}`}
              color={lowProducts.length === 0 ? colors.green : colors.red}
              background={lowProducts.length === 0 ? colors.greenBg : colors.redBg}
              onPress={() => router.push("/low-stock")}
            />
            <Tile
              icon="search-outline"
              title="Find"
              color={colors.green}
              background={colors.greenBg}
              onPress={() => router.push("/scan")}
            />
            <Tile
              icon="receipt-outline"
              title="Expenses"
              color={colors.darkRed}
              background={colors.redBg}
              onPress={() => router.push("/expenses")}
            />
          </View>

          {/* Filter chips */}
          <View style={styles.chipRow}>
            <Chip label={`All ${products.length}`} active={filter === "all"} onPress={() => setFilter("all")} />
            <Chip label={`Low ${lowProducts.length}`} active={filter === "low"} onPress={() => setFilter("low")} />
            <Chip
              label={`Loose ${looseProducts.length}`}
              active={filter === "loose"}
              onPress={() => setFilter("loose")}
            />
          </View>

          {/* Category chips: only when some products have a category.
              A sideways-scrolling row; tap the chosen one again to show all. */}
          {categories.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryRow}
            >
              {categories.map((name) => (
                <Chip
                  key={name}
                  label={name}
                  active={categoryFilter === name}
                  onPress={() => setCategoryFilter(categoryFilter === name ? null : name)}
                />
              ))}
            </ScrollView>
          ) : null}
        </>
      )}
    </View>
  );

  return (
    <KeyboardSafe style={styles.screen}>
      <FlatList
        ref={listRef}
        data={shownProducts}
        // scrollToIndex can fail if that row isn't drawn yet: then scroll
        // close to it first and try again a moment later
        onScrollToIndexFailed={(info) => {
          listRef.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: true });
          setTimeout(() => {
            listRef.current?.scrollToIndex({ index: info.index, viewPosition: 0.1, animated: true });
          }, 300);
        }}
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
        renderItem={({ item, index }) => {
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
                    onPress={() => openRestock(item.id, index)}
                  />
                ) : null}
                <Button
                  title={isSoldOut ? "Out" : "Sell"}
                  color="green"
                  size="small"
                  disabled={isSoldOut}
                  style={styles.sellButton}
                  onPress={() => handleSell(item)}
                />
              </View>

              {/* Only the product being restocked shows this box */}
              {isRestocking ? (
                <View style={styles.restockBox}>
                  <TextInput
                    placeholderTextColor={colors.textMuted}
                    style={styles.restockInput}
                    placeholder="How many?"
                    keyboardType="number-pad"
                    autoFocus
                    value={restockText}
                    onChangeText={setRestockText}
                  />
                  {/* Optional: only if the supplier's price changed */}
                  <TextInput
                    placeholderTextColor={colors.textMuted}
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
    </KeyboardSafe>
  );
}

// A filter chip: filled green when chosen
type ChipProps = {
  label: string;
  active: boolean;
  onPress: () => void;
};

function Chip(props: ChipProps) {
  const styles = useStyles(makeStyles);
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
  const styles = useStyles(makeStyles);
  return (
    <View style={[styles.pill, { backgroundColor: props.background }]}>
      <Text style={[styles.pillText, { color: props.color }]}>{props.text}</Text>
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
    },
    content: {
      padding: 12,
      paddingTop: 2,
      paddingBottom: 32,
    },
    pressed: {
      opacity: 0.7,
    },
    searchBar: {
      flexDirection: "row",
      alignItems: "center",
      paddingLeft: 12,
      paddingRight: 4,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      marginBottom: 10,
      ...cardShadow, // `...` copies all the shadow settings in here
    },
    searchInput: {
      flex: 1,
      paddingHorizontal: 8,
      paddingVertical: 9,
      fontSize: font(15),
      color: colors.text,
    },
    clearButton: {
      padding: 6,
    },
    scanCircle: {
      width: 36,
      height: 36,
      borderRadius: 18, // half the width = a circle
      backgroundColor: colors.green,
      alignItems: "center",
      justifyContent: "center",
      marginVertical: 4,
    },
    todayCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingVertical: 14,
      paddingHorizontal: 16,
      borderRadius: radius.large,
      backgroundColor: colors.green,
      marginBottom: 10,
    },
    todayLabelRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    reportPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingVertical: 8,
      paddingHorizontal: 14,
      borderRadius: 999,
      backgroundColor: colors.white,
    },
    reportPillText: {
      fontSize: font(14),
      fontWeight: "bold",
      color: colors.green,
    },
    todayLabel: {
      fontSize: font(11),
      fontWeight: "bold",
      letterSpacing: 1,
      color: colors.white,
      opacity: 0.9,
    },
    todayPesos: {
      fontSize: font(28),
      fontWeight: "bold",
      color: colors.white,
      marginTop: 2,
    },
    todaySmall: {
      fontSize: font(12),
      color: colors.white,
      opacity: 0.9,
    },
    todayCash: {
      fontSize: font(14),
      fontWeight: "bold",
      color: colors.yellow,
    },
    flex1: {
      flex: 1,
    },
    resultsTitle: {
      fontSize: font(13),
      color: colors.textMuted,
      marginBottom: 6,
      marginLeft: 4,
    },
    undoBar: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingVertical: 6,
      paddingHorizontal: 10,
      borderRadius: radius.medium,
      backgroundColor: colors.yellowBg,
      marginBottom: 10,
    },
    undoText: {
      flex: 1,
      fontSize: font(14),
      color: colors.text,
    },
    tileRow: {
      flexDirection: "row",
      paddingVertical: 10,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      marginBottom: 10,
      ...cardShadow,
    },
    tile: {
      flex: 1,
      alignItems: "center",
    },
    tileIcon: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 4,
    },
    tileTitle: {
      fontSize: font(13),
      fontWeight: "bold",
    },
    rowTitle: {
      fontSize: font(13),
      fontWeight: "bold",
      color: colors.textMuted,
      marginBottom: 6,
      marginLeft: 2,
    },
    quickRow: {
      gap: 8,
      paddingBottom: 10,
      paddingHorizontal: 2, // room for the card shadows
    },
    quickCard: {
      width: 84,
      padding: 8,
      alignItems: "center",
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    quickSoldOut: {
      opacity: 0.45,
    },
    quickThumb: {
      width: 44,
      height: 44,
      borderRadius: radius.small,
      marginRight: 0, // (thumbEmpty has a right margin for the list; not here)
      marginBottom: 4,
    },
    quickName: {
      fontSize: font(12),
      fontWeight: "bold",
      color: colors.text,
    },
    quickPrice: {
      fontSize: font(12),
      color: colors.green,
      fontWeight: "bold",
    },
    categoryRow: {
      gap: 6,
      marginBottom: 8,
    },
    chipRow: {
      flexDirection: "row",
      gap: 6,
      marginBottom: 8,
    },
    chip: {
      paddingVertical: 5,
      paddingHorizontal: 12,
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
      fontSize: font(13),
      color: colors.textSoft,
      fontWeight: "bold",
    },
    chipTextActive: {
      color: colors.white,
    },
    empty: {
      fontSize: font(16),
      textAlign: "center",
      marginTop: 30,
      color: colors.textSoft,
    },
    card: {
      paddingVertical: 8,
      paddingHorizontal: 10,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      marginBottom: 6,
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
      width: 40,
      height: 40,
      borderRadius: radius.small,
      marginRight: 10,
    },
    thumbEmpty: {
      width: 40,
      height: 40,
      borderRadius: radius.small,
      marginRight: 10,
      backgroundColor: colors.greenBg,
      alignItems: "center",
      justifyContent: "center",
    },
    thumbLetter: {
      fontSize: font(17),
      fontWeight: "bold",
      color: colors.green,
    },
    nameBox: {
      flex: 1,
    },
    name: {
      fontSize: font(15),
      fontWeight: "bold",
      color: colors.text,
    },
    infoRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginTop: 2,
    },
    price: {
      fontSize: font(14),
      color: colors.textSoft,
    },
    pill: {
      paddingVertical: 2,
      paddingHorizontal: 8,
      borderRadius: 999,
    },
    pillText: {
      fontSize: font(12),
      fontWeight: "bold",
    },
    plusButton: {
      marginLeft: 6,
      width: 36,
      paddingHorizontal: 0,
    },
    sellButton: {
      marginLeft: 6,
      minWidth: 58,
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
      fontSize: font(16),
      color: colors.text,
      backgroundColor: colors.card,
    },
    gapLeft: {
      marginLeft: 8,
    },
  });
}

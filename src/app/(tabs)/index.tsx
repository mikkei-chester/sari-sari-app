import Ionicons from "@expo/vector-icons/Ionicons";
import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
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

import Badge from "@/components/Badge";
import Button, { IconName } from "@/components/Button";
import Header from "@/components/Header";
import KeyboardSafe from "@/components/KeyboardSafe";
import Money from "@/components/Money";
import PressableScale from "@/components/PressableScale";
import ProductPicker, { PickedItem } from "@/components/ProductPicker";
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
import { cardShadow, formatPeso, minTap, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// One of the 6 quick-action tiles: an icon in a colored circle and its name
// under it (every icon has a text label, Design Brief)
type TileProps = {
  icon: IconName;
  title: string;
  color: string; // the icon's color
  background: string; // the circle's color
  onPress: () => void;
};

function Tile(props: TileProps) {
  const { font } = useTheme();
  const styles = useStyles(makeStyles);
  return (
    <PressableScale style={styles.tile} onPress={props.onPress} accessibilityLabel={props.title}>
      <View style={[styles.tileIcon, { backgroundColor: props.background }]}>
        <Ionicons name={props.icon} size={font(26)} color={props.color} />
      </View>
      <Text style={styles.tileTitle} numberOfLines={1}>
        {props.title}
      </Text>
    </PressableScale>
  );
}

// A product's small picture. No photo, or the file is missing (e.g. a photo
// from another phone) → a soft box with the first letter instead.
function Thumb(props: { photo: string | null; name: string }) {
  const styles = useStyles(makeStyles);
  // true after the picture failed to load
  const [broken, setBroken] = useState(false);
  if (props.photo !== null && !broken) {
    return (
      <Image source={{ uri: photoUri(props.photo) }} style={styles.thumb} onError={() => setBroken(true)} />
    );
  }
  return (
    <View style={styles.thumbEmpty}>
      <Text style={styles.thumbLetter}>{props.name.charAt(0).toUpperCase()}</Text>
    </View>
  );
}

// Which products the list shows (the chips above the list)
type Filter = "all" | "low" | "loose";

// The main screen ("/"): what's used at the counter all day.
// From the top: today's money card, the big Scan to sell button (THE main
// action), 6 quick actions, Quick sell, then the products with search.
export default function Index() {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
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
    Alert.alert(t("home.undoTitle"), t("home.undoMessage", { quantity: sale.quantity, name: sale.productName }), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("home.undo"), style: "destructive", onPress: () => handleUndo(sale) },
    ]);
  }

  async function handleUndo(sale: RecentSale) {
    try {
      await undoSale(db, sale);
      await loadProducts(); // the bar now shows the sale before it, or disappears
    } catch (error) {
      Alert.alert(t("home.couldntUndo"), String(error));
    }
  }

  async function handleSell(product: Product) {
    try {
      await sell(db, product, 1); // save to the database first...
      await loadProducts(); // ...then refresh the screen from it
    } catch (error) {
      Alert.alert(t("home.couldntSell"), String(error));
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

  // The Restock tile: pick several products and how many arrived
  const [restockPickerOpen, setRestockPickerOpen] = useState(false);

  async function handleRestockPicked(items: PickedItem[]) {
    setRestockPickerOpen(false);
    try {
      // One restock() per product (each is its own transaction in db.ts)
      for (const item of items) {
        await restock(db, item.product.id, item.quantity);
      }
      await loadProducts();
      let pieces = 0;
      for (const item of items) {
        pieces = pieces + item.quantity;
      }
      Alert.alert(
        t("home.addedToStock"),
        t("home.addedToStockMessage", { pieces: pieces, count: items.length })
      );
    } catch (error) {
      Alert.alert(t("home.couldntRestock"), String(error));
    }
  }

  async function handleAddStock(id: number) {
    // Turn the typed text into a whole number. "12" -> 12, "abc" -> NaN
    const quantity = parseInt(restockText, 10);
    if (isNaN(quantity) || quantity <= 0) {
      Alert.alert(t("home.invalidQuantity"), t("home.invalidQuantityMessage"));
      return;
    }

    // New cost is optional: empty = keep the old cost (undefined = "not given")
    let newCost: number | undefined = undefined;
    if (restockCostText.trim() !== "") {
      newCost = parseFloat(restockCostText);
      if (isNaN(newCost) || newCost < 0) {
        Alert.alert(t("home.invalidCost"), t("home.invalidCostMessage"));
        return;
      }
    }

    try {
      await restock(db, id, quantity, newCost);
      await loadProducts();
      closeRestock();
    } catch (error) {
      Alert.alert(t("home.couldntRestock"), String(error));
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
      {/* Search at the top, with the scan button inside (like the reference pictures) */}
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={font(20)} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder={t("home.searchPlaceholder")}
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
          accessibilityLabel={t("home.searchPlaceholder")}
        />
        {search !== "" ? (
          <Pressable
            style={styles.clearButton}
            onPress={() => setSearch("")}
            accessibilityRole="button"
            accessibilityLabel={t("home.clearSearch")}
          >
            <Ionicons name="close-circle" size={font(22)} color={colors.textMuted} />
          </Pressable>
        ) : null}
        <Pressable
          style={styles.scanCircle}
          onPress={() => router.push("/scan")}
          accessibilityRole="button"
          accessibilityLabel={t("home.findByBarcode")}
        >
          <Ionicons name="scan" size={font(20)} color={colors.white} />
        </Pressable>
      </View>

      {/* While searching, the dashboard hides so the results sit right under
          the search bar. (`null` keeps its place, so the search box keeps
          the keyboard while the rest disappears.) */}
      {isSearching ? null : (
        <>
          {/* Today's money card, like GCash's balance card. The eye button
              hides the money (handy when customers can see the screen). */}
          {today !== null ? (
            <View style={styles.todayCard}>
              <View style={styles.todayLabelRow}>
                <Text style={styles.todayLabel}>{t("home.today", { date: todayText })}</Text>
                <Pressable
                  onPress={toggleHideMoney}
                  hitSlop={12}
                  style={styles.eyeButton}
                  accessibilityRole="button"
                  accessibilityLabel={hideMoney ? t("home.showMoney") : t("home.hideMoney")}
                >
                  <Ionicons name={hideMoney ? "eye-off-outline" : "eye-outline"} size={font(18)} color={colors.white} />
                  <Text style={styles.eyeText}>{hideMoney ? t("home.show") : t("home.hide")}</Text>
                </Pressable>
              </View>
              <Text style={styles.todaySmallLabel}>{t("home.cashInDrawer")}</Text>
              <Money value={today.cashExpected} size={34} color={colors.white} countUp hidden={hideMoney} />
              <View style={styles.todayStats}>
                <View style={styles.flex1}>
                  <Text style={styles.todaySmallLabel}>{t("home.sales")}</Text>
                  <Money value={today.pesos} size={17} color={colors.yellow} hidden={hideMoney} />
                </View>
                <View style={styles.flex1}>
                  <Text style={styles.todaySmallLabel}>{t("home.itemsSold")}</Text>
                  <Text style={styles.todayStatText}>{today.items}</Text>
                </View>
              </View>
            </View>
          ) : null}

          {/* THE main action: one big button */}
          <Button
            title={t("home.scanToSell")}
            icon="scan"
            color="green"
            size="big"
            style={styles.scanToSell}
            onPress={() => router.push("/sell")}
          />

          {/* Only shown when there's a sale from the last 5 minutes */}
          {recentSale !== null ? (
            <View style={styles.undoBar}>
              <Ionicons name="time-outline" size={font(18)} color={colors.orange} />
              <Text style={styles.undoText} numberOfLines={1}>
                {t("home.lastSale", { quantity: recentSale.quantity, name: recentSale.productName })}
              </Text>
              <Button title={t("home.undo")} color="orange" outline size="small" onPress={() => confirmUndo(recentSale)} />
            </View>
          ) : null}

          {/* Quick actions: 6 tiles, 3 per row, each with its name */}
          <View style={styles.tileGrid}>
            <Tile
              icon="add-circle-outline"
              title={t("home.tileAdd")}
              color={colors.blue}
              background={colors.blueBg}
              onPress={() => router.push("/add")}
            />
            <Tile
              icon="cube-outline"
              title={t("home.tileRestock")}
              color={colors.blue}
              background={colors.blueBg}
              onPress={() => setRestockPickerOpen(true)}
            />
            <Tile
              icon="people-outline"
              title={t("home.tileUtang")}
              color={colors.purple}
              background={colors.purpleBg}
              onPress={() => router.push("/customers")}
            />
            <Tile
              icon="receipt-outline"
              title={t("home.tileExpenses")}
              color={colors.darkRed}
              background={colors.redBg}
              onPress={() => router.push("/expenses")}
            />
            <Tile
              icon="alert-circle-outline"
              title={
                lowProducts.length === 0
                  ? t("home.tileLowStock")
                  : t("home.tileLowStockCount", { count: lowProducts.length })
              }
              color={lowProducts.length === 0 ? colors.green : colors.red}
              background={lowProducts.length === 0 ? colors.greenBg : colors.redBg}
              onPress={() => router.push("/low-stock")}
            />
            <Tile
              icon="stats-chart-outline"
              title={t("home.tileReport")}
              color={colors.green}
              background={colors.greenBg}
              onPress={() => router.push("/today")}
            />
          </View>

          {/* Quick sell: the starred products, one tap = sell 1 (long press = open it) */}
          {favorites.length > 0 ? (
            <>
              <Header title={t("home.quickSell")} />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.quickRow}
              >
                {favorites.map((item) => {
                  const soldOut = item.trackStock && item.stock === 0;
                  return (
                    <PressableScale
                      key={item.id}
                      disabled={soldOut}
                      style={[styles.quickCard, soldOut ? styles.quickSoldOut : null]}
                      onPress={() => handleSell(item)}
                      onLongPress={() =>
                        router.push({ pathname: "/product/[id]", params: { id: item.id } })
                      }
                      accessibilityLabel={t("home.quickSellLabel", { name: item.name, price: formatPeso(item.price) })}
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
                      <Text style={styles.quickPrice}>{soldOut ? t("home.out") : formatPeso(item.price)}</Text>
                    </PressableScale>
                  );
                })}
              </ScrollView>
            </>
          ) : null}

          <Header title={t("home.products")} />
        </>
      )}

      {isSearching ? (
        <Text style={styles.resultsTitle}>
          {shownProducts.length === 1
            ? t("home.resultsOne")
            : t("home.resultsMany", { count: shownProducts.length })}
        </Text>
      ) : (
        <>
          {/* Filter chips */}
          <View style={styles.chipRow}>
            <Chip label={t("home.chipAll", { count: products.length })} active={filter === "all"} onPress={() => setFilter("all")} />
            <Chip label={t("home.chipLow", { count: lowProducts.length })} active={filter === "low"} onPress={() => setFilter("low")} />
            <Chip
              label={t("home.chipLoose", { count: looseProducts.length })}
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
              ? t("home.noProducts")
              : search !== ""
                ? t("home.noMatch", { search: search })
                : t("home.nothingHere")}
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
                  <Thumb photo={item.photo} name={item.name} />
                  <View style={styles.nameBox}>
                    <Text style={styles.name} numberOfLines={2}>
                      {item.name}
                    </Text>
                    <View style={styles.infoRow}>
                      <Text style={styles.price}>{formatPeso(item.price)}</Text>
                      {/* A colored pill for the stock, like "Low Stock" in the references */}
                      {!item.trackStock ? (
                        <Badge text={t("home.loose")} tone="grey" />
                      ) : isSoldOut ? (
                        <Badge text={t("home.out")} tone="red" />
                      ) : isLow ? (
                        <Badge text={t("home.left", { count: item.stock })} tone="red" />
                      ) : (
                        <Badge text={t("home.left", { count: item.stock })} tone="green" />
                      )}
                    </View>
                  </View>
                </Pressable>

                {/* No restock for loose items: there's no stock number */}
                {item.trackStock ? (
                  <Pressable
                    style={({ pressed }) => [styles.plusButton, pressed ? styles.pressed : null]}
                    onPress={() => openRestock(item.id, index)}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={t("home.restockLabel", { name: item.name })}
                  >
                    <Ionicons name="add" size={font(22)} color={colors.blue} />
                  </Pressable>
                ) : null}
                <Button
                  title={isSoldOut ? t("home.out") : t("home.sell")}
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
                    placeholder={t("home.howMany")}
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
                    placeholder={item.cost !== null ? t("home.costHint", { cost: item.cost }) : t("home.costEmpty")}
                    keyboardType="decimal-pad"
                    value={restockCostText}
                    onChangeText={setRestockCostText}
                  />
                  <Button title={t("home.addStock")} color="blue" size="small" style={styles.gapLeft} onPress={() => handleAddStock(item.id)} />
                  <Button title={t("common.close")} color="grey" outline size="small" style={styles.gapLeft} onPress={closeRestock} />
                </View>
              ) : null}
            </View>
          );
        }}
      />

      {/* Restock tile: choose what arrived from the supplier */}
      <ProductPicker
        visible={restockPickerOpen}
        mode="restock"
        title={t("home.restockPickerTitle")}
        confirmLabel={t("home.restockPickerConfirm")}
        onCancel={() => setRestockPickerOpen(false)}
        onConfirm={handleRestockPicked}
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
    <Pressable
      style={[styles.chip, props.active ? styles.chipActive : null]}
      onPress={props.onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: props.active }}
    >
      <Text style={[styles.chipText, props.active ? styles.chipTextActive : null]}>{props.label}</Text>
    </Pressable>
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
      width: 44,
      height: 44,
      borderRadius: 22, // half the width = a circle
      backgroundColor: colors.green,
      alignItems: "center",
      justifyContent: "center",
      marginVertical: 4,
    },
    todayCard: {
      paddingVertical: 14,
      paddingHorizontal: 16,
      borderRadius: radius.large,
      backgroundColor: colors.green,
      marginBottom: 12,
      ...cardShadow,
    },
    todayLabelRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 4,
    },
    todayLabel: {
      fontSize: font(14),
      fontWeight: "bold",
      color: colors.white,
    },
    eyeButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      minHeight: 36,
      paddingHorizontal: 10,
      borderRadius: 999,
      backgroundColor: "rgba(255, 255, 255, 0.18)", // white, mostly see-through
    },
    eyeText: {
      fontSize: font(13),
      fontWeight: "bold",
      color: colors.white,
    },
    todaySmallLabel: {
      fontSize: font(13),
      color: colors.white,
      opacity: 0.85,
    },
    todayStats: {
      flexDirection: "row",
      marginTop: 10,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: "rgba(255, 255, 255, 0.25)",
    },
    todayStatText: {
      fontSize: font(17),
      fontWeight: "bold",
      color: colors.yellow,
    },
    scanToSell: {
      marginBottom: 12,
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
    tileGrid: {
      flexDirection: "row",
      flexWrap: "wrap", // 3 tiles per row, then the next row
      paddingVertical: 6,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      marginBottom: 4,
      ...cardShadow,
    },
    tile: {
      width: "33.33%", // a third of the row
      alignItems: "center",
      paddingVertical: 10,
      paddingHorizontal: 4,
    },
    tileIcon: {
      width: 52,
      height: 52,
      borderRadius: 26,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 6,
    },
    tileTitle: {
      fontSize: font(14),
      fontWeight: "bold",
      color: colors.text,
    },
    quickRow: {
      gap: 8,
      paddingBottom: 10,
      paddingHorizontal: 2, // room for the card shadows
    },
    quickCard: {
      width: 96,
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
      minHeight: 40, // easy to tap (with the gap around it)
      justifyContent: "center",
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
    plusButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      borderWidth: 1.5,
      borderColor: colors.blue,
      alignItems: "center",
      justifyContent: "center",
      marginLeft: 6,
    },
    sellButton: {
      marginLeft: 8,
      minWidth: minTap + 12,
    },
    restockBox: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 10,
    },
    restockInput: {
      flex: 1,
      minHeight: minTap,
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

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
import Button from "@/components/Button";
import Icon, { MIconName } from "@/components/Icon";
import KeyboardSafe from "@/components/KeyboardSafe";
import Money from "@/components/Money";
import PressableScale from "@/components/PressableScale";
import ProductPicker, { PickedItem } from "@/components/ProductPicker";
import Toast from "@/components/Toast";
import {
  getAllProducts,
  getCustomersWithBalance,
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
import { cardShadow, Colors, formatPeso, radius, weight } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// ─── Small helpers ────────────────────────────────────────────────────

// The soft color pairs used for tiles: a pale background + a strong color
type Tone = "green" | "blue" | "purple" | "yellow" | "red" | "grey";

function toneColors(colors: Colors, tone: Tone): { background: string; color: string } {
  if (tone === "green") return { background: colors.greenBg, color: colors.green };
  if (tone === "blue") return { background: colors.blueBg, color: colors.blue };
  if (tone === "purple") return { background: colors.purpleBg, color: colors.purple };
  if (tone === "yellow") return { background: colors.yellowBg, color: colors.orange };
  if (tone === "red") return { background: colors.redBg, color: colors.red };
  return { background: colors.greyBg, color: colors.textSoft };
}

// "Lucky Me! Pancit Canton" → "LM", "Egg" → "E" (for products without a photo)
function initials(name: string): string {
  // Keep letters, numbers and spaces; then split into words
  const words = name.replace(/[^A-Za-z0-9 ]/g, " ").trim().split(/\s+/);
  if (words.length >= 2 && words[0] !== "" && words[1] !== "") {
    return (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
  }
  return name.charAt(0).toUpperCase();
}

// Each product always gets the same tile color, picked from its name
const TILE_TONES: Tone[] = ["red", "yellow", "blue", "purple", "green", "grey"];

function toneForName(name: string): Tone {
  let sum = 0;
  for (let i = 0; i < name.length; i++) {
    sum = sum + name.charCodeAt(i);
  }
  return TILE_TONES[sum % TILE_TONES.length];
}

// ─── Small parts of the screen ────────────────────────────────────────

// One of the 6 quick-action tiles: a filled icon in a soft rounded square,
// its name under it, and maybe a small count bubble (e.g. 4 low items)
type TileProps = {
  icon: MIconName;
  title: string;
  tone: Tone;
  count?: number; // shown as a bubble when above 0
  countTone?: "red" | "purple";
  onPress: () => void;
};

function Tile(props: TileProps) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const tone = toneColors(colors, props.tone);
  const showCount = props.count !== undefined && props.count > 0;
  return (
    <PressableScale style={styles.tile} onPress={props.onPress} accessibilityLabel={props.title}>
      <View style={[styles.tileIcon, { backgroundColor: tone.background }]}>
        <Icon name={props.icon} size={font(26)} color={tone.color} />
        {showCount ? (
          <View style={[styles.countBubble, { backgroundColor: props.countTone === "purple" ? colors.purple : colors.red }]}>
            <Text style={styles.countText}>{props.count}</Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.tileTitle} numberOfLines={1}>
        {props.title}
      </Text>
    </PressableScale>
  );
}

// A product's picture: the photo, or (no photo / the file is missing, e.g.
// after a restore) a colored tile with its initials
function Thumb(props: { photo: string | null; name: string; size: number }) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const [broken, setBroken] = useState(false); // true after the picture failed to load
  const box = { width: props.size, height: props.size };
  if (props.photo !== null && !broken) {
    return (
      <Image source={{ uri: photoUri(props.photo) }} style={[styles.thumb, box]} onError={() => setBroken(true)} />
    );
  }
  const tone = toneColors(colors, toneForName(props.name));
  return (
    <View style={[styles.thumb, box, { backgroundColor: tone.background }]}>
      <Text style={[styles.thumbLetters, { color: tone.color, fontSize: font(props.size * 0.34) }]}>
        {initials(props.name)}
      </Text>
    </View>
  );
}

// A filter chip with a count, e.g. [All 11] [Low 4] [Loose 1]
type ChipProps = {
  label: string;
  count?: number;
  tone: "green" | "red" | "grey";
  active: boolean;
  onPress: () => void;
};

function Chip(props: ChipProps) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  // Chosen: solid color + white text. Not chosen: pale tint + colored text.
  const strong = props.tone === "green" ? colors.green : props.tone === "red" ? colors.red : colors.textSoft;
  const pale = props.tone === "green" ? colors.greenBg : props.tone === "red" ? colors.redBg : colors.greyBg;
  return (
    <Pressable
      style={[styles.chip, { backgroundColor: props.active ? strong : pale }]}
      onPress={props.onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: props.active }}
    >
      <Text style={[styles.chipText, { color: props.active ? colors.white : strong }]}>{props.label}</Text>
      {props.count !== undefined ? (
        <View style={[styles.chipCount, { backgroundColor: props.active ? "rgba(255,255,255,0.25)" : colors.card }]}>
          <Text style={[styles.chipCountText, { color: props.active ? colors.white : strong }]}>{props.count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

// Which products the list shows (the chips above the list)
type Filter = "all" | "low" | "loose";

// ─── The screen ───────────────────────────────────────────────────────

// The main screen ("/"), from the Google Stitch design ("Clean & light"):
// search + scan at the top, the green money card, the big Scan to sell button
// (THE main action), 6 quick actions, Quick sell, then the products.
export default function Index() {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  // The database opened by SQLiteProvider in _layout.tsx
  const db = useSQLiteContext();

  // React remembers these between renders; set...() replaces them and redraws
  const [products, setProducts] = useState<Product[]>([]);
  // The newest sale from the last 5 minutes, for the Undo bar. null = no bar.
  const [recentSale, setRecentSale] = useState<RecentSale | null>(null);
  // Today's numbers for the money card (null while loading)
  const [today, setToday] = useState<SalesTotals | null>(null);
  // How many customers owe something (the bubble on the Utang tile)
  const [peopleOwing, setPeopleOwing] = useState(0);
  // What's typed in the search box, and which chip is chosen
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  // The eye on the money card: true = show "₱ ••••" instead of the amounts.
  // Saved in the settings table, so the app remembers it.
  const [hideMoney, setHideMoney] = useState(false);
  // Categories that products use (for the chips), and the chosen one (null = all)
  const [categories, setCategories] = useState<string[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  // The "✓ Sold 1 × Coke" message at the top (null = hidden)
  const [toast, setToast] = useState<string | null>(null);

  // Read everything the screen shows from the database.
  // Called when the screen opens, and again after every sell or restock,
  // so the screen always matches what's saved.
  async function loadProducts() {
    try {
      const loaded = await getAllProducts(db);
      setProducts(loaded);
      setRecentSale(await getRecentSale(db));
      setToday(await getSalesTotals(db, 1)); // 1 day = today
      setCategories(await getUsedCategories(db));
      const hidden = await getSetting(db, "hide_money");
      setHideMoney(hidden === "1");
      const customers = await getCustomersWithBalance(db);
      setPeopleOwing(customers.filter((customer) => customer.balance > 0).length);
    } catch (error) {
      console.log("Couldn't load products:", error);
    }
  }

  // useFocusEffect runs EVERY time this screen comes into view: when the app
  // opens, and when you come back from another screen.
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
      const saleId = await sell(db, product, 1); // save to the database first...
      await loadProducts(); // ...then refresh the screen from it
      if (saleId !== null) {
        setToast(t("home.soldToast", { name: product.name, price: formatPeso(product.price) }));
      }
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

  // e.g. "Tuesday, Oct 20" (the card shows it in capitals)
  const todayText = new Date().toLocaleDateString("en-PH", { weekday: "long", month: "short", day: "numeric" });

  // Everything above the product list. It goes in the FlatList's
  // ListHeaderComponent, so the whole screen scrolls together.
  const header = (
    <View>
      {/* Search at the top, with the round scan button inside */}
      <View style={styles.searchBar}>
        <Icon name="search" size={font(22)} color={colors.textMuted} />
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
            <Icon name="cancel" size={font(22)} color={colors.textMuted} />
          </Pressable>
        ) : null}
        <Pressable
          style={({ pressed }) => [styles.scanCircle, pressed ? styles.pressed : null]}
          onPress={() => router.push("/scan")}
          accessibilityRole="button"
          accessibilityLabel={t("home.findByBarcode")}
        >
          <Icon name="barcode-reader" size={font(22)} color={colors.white} />
        </Pressable>
      </View>

      {/* While searching, the dashboard hides so the results sit right under
          the search bar. (`null` keeps its place, so the search box keeps
          the keyboard while the rest disappears.) */}
      {isSearching ? null : (
        <>
          {/* The money card, like GCash's balance card. "Hide" covers the
              money (handy when customers can see the screen). */}
          {today !== null ? (
            <View style={styles.todayCard}>
              <View style={styles.todayLabelRow}>
                <View style={styles.liveDot} />
                <Text style={styles.todayLabel} numberOfLines={1}>
                  {t("home.today", { date: todayText })}
                </Text>
                <Pressable
                  onPress={toggleHideMoney}
                  hitSlop={12}
                  style={styles.eyeButton}
                  accessibilityRole="button"
                  accessibilityLabel={hideMoney ? t("home.showMoney") : t("home.hideMoney")}
                >
                  <Icon name={hideMoney ? "visibility-off" : "visibility"} size={font(16)} color={colors.white} />
                  <Text style={styles.eyeText}>{hideMoney ? t("home.show") : t("home.hide")}</Text>
                </Pressable>
              </View>
              <Text style={styles.todaySmallLabel}>{t("home.cashInDrawer")}</Text>
              <Money value={today.cashExpected} size={34} color={colors.white} countUp hidden={hideMoney} />
              <View style={styles.todayStats}>
                <View style={styles.flex1}>
                  <Text style={styles.todaySmallLabel}>{t("home.sales")}</Text>
                  <Money value={today.pesos} size={20} color={colors.white} hidden={hideMoney} />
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
            mIcon="qr-code-scanner"
            color="green"
            size="big"
            style={styles.scanToSell}
            onPress={() => router.push("/sell")}
          />

          {/* Only shown when there's a sale from the last 5 minutes */}
          {recentSale !== null ? (
            <View style={styles.undoBar}>
              <Icon name="history" size={font(20)} color={colors.orange} />
              <Text style={styles.undoText} numberOfLines={1}>
                {t("home.lastSale", { quantity: recentSale.quantity, name: recentSale.productName })}
              </Text>
              <Button title={t("home.undo")} color="orange" outline size="small" onPress={() => confirmUndo(recentSale)} />
            </View>
          ) : null}

          {/* Quick actions: 6 tiles, 3 per row */}
          <View style={styles.tileGrid}>
            <Tile icon="add" title={t("home.tileAdd")} tone="green" onPress={() => router.push("/add")} />
            <Tile
              icon="inventory-2"
              title={t("home.tileRestock")}
              tone="blue"
              onPress={() => setRestockPickerOpen(true)}
            />
            <Tile
              icon="menu-book"
              title={t("home.tileUtang")}
              tone="purple"
              count={peopleOwing}
              countTone="purple"
              onPress={() => router.push("/customers")}
            />
            <Tile icon="receipt-long" title={t("home.tileExpenses")} tone="yellow" onPress={() => router.push("/expenses")} />
            <Tile
              icon="error"
              title={t("home.tileLowStock")}
              tone="red"
              count={lowProducts.length}
              countTone="red"
              onPress={() => router.push("/low-stock")}
            />
            <Tile icon="bar-chart" title={t("home.tileReport")} tone="green" onPress={() => router.push("/today")} />
          </View>

          {/* Quick sell: the starred products, one tap = sell 1 (long press = open it) */}
          {favorites.length > 0 ? (
            <>
              <Text style={styles.sectionTitle}>{t("home.quickSell")}</Text>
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
                      <Thumb photo={item.photo} name={item.name} size={40} />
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

          <View style={styles.productsTitleRow}>
            <Text style={styles.sectionTitle}>{t("home.products")}</Text>
            <Text style={styles.sectionCount}>{t("home.productsCount", { count: products.length })}</Text>
          </View>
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
            <Chip
              label={t("home.chipAllLabel")}
              count={products.length}
              tone="green"
              active={filter === "all"}
              onPress={() => setFilter("all")}
            />
            <Chip
              label={t("home.chipLowLabel")}
              count={lowProducts.length}
              tone="red"
              active={filter === "low"}
              onPress={() => setFilter("low")}
            />
            <Chip
              label={t("home.chipLooseLabel")}
              count={looseProducts.length}
              tone="grey"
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
                  tone="grey"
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
          // All rows together look like ONE white card (Stitch design):
          // round corners only on the first and last row, lines in between
          const isFirst = index === 0;
          const isLast = index === shownProducts.length - 1;

          return (
            <View style={[styles.rowCard, isFirst ? styles.rowFirst : null, isLast ? styles.rowLast : styles.rowLine]}>
              <View style={styles.row}>
                {/* Tap the picture / name / price to open the product's own screen */}
                <Pressable
                  style={styles.details}
                  onPress={() => router.push({ pathname: "/product/[id]", params: { id: item.id } })}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.name}, ${formatPeso(item.price)}`}
                >
                  <Thumb photo={item.photo} name={item.name} size={48} />
                  <View style={styles.nameBox}>
                    <Text style={styles.name} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <View style={styles.infoRow}>
                      <Text style={styles.price}>{formatPeso(item.price)}</Text>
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
                    <Icon name="add" size={font(24)} color={colors.textSoft} />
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

      {/* "✓ Sold 1 × Coke · ₱20.00" slides in at the top */}
      <Toast message={toast} onHide={() => setToast(null)} />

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

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
    },
    content: {
      paddingHorizontal: 16,
      paddingTop: 4,
      paddingBottom: 32,
    },
    pressed: {
      opacity: 0.7,
    },
    flex1: {
      flex: 1,
    },

    // Search
    searchBar: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: 52,
      paddingLeft: 16,
      paddingRight: 4,
      borderRadius: 999, // a pill
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      marginBottom: 14,
      ...cardShadow,
    },
    searchInput: {
      flex: 1,
      paddingHorizontal: 10,
      paddingVertical: 10,
      fontSize: font(16),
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
    },

    // Money card
    todayCard: {
      paddingVertical: 18,
      paddingHorizontal: 18,
      borderRadius: radius.large,
      backgroundColor: colors.green,
      marginBottom: 14,
      ...cardShadow,
    },
    todayLabelRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginBottom: 14,
    },
    liveDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: "#7dda9c", // a light green dot (Stitch)
    },
    todayLabel: {
      flex: 1,
      fontSize: font(12),
      fontWeight: weight.semibold,
      letterSpacing: 0.8,
      textTransform: "uppercase", // "TODAY · TUESDAY, OCT 20"
      color: colors.white,
      opacity: 0.9,
    },
    eyeButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      minHeight: 32,
      paddingHorizontal: 12,
      borderRadius: 999,
      backgroundColor: "rgba(255, 255, 255, 0.16)", // white, mostly see-through
    },
    eyeText: {
      fontSize: font(13),
      fontWeight: weight.semibold,
      color: colors.white,
    },
    todaySmallLabel: {
      fontSize: font(14),
      color: colors.white,
      opacity: 0.85,
      marginBottom: 2,
    },
    todayStats: {
      flexDirection: "row",
      marginTop: 14,
      paddingTop: 14,
      borderTopWidth: 1,
      borderTopColor: "rgba(255, 255, 255, 0.2)",
    },
    todayStatText: {
      fontSize: font(20),
      fontWeight: weight.bold,
      color: colors.white,
    },
    scanToSell: {
      marginBottom: 14,
    },

    // Undo bar
    undoBar: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingVertical: 4,
      paddingLeft: 12,
      paddingRight: 4,
      borderRadius: radius.medium,
      backgroundColor: colors.yellowBg,
      marginBottom: 14,
    },
    undoText: {
      flex: 1,
      fontSize: font(14),
      color: colors.text,
    },

    // Quick actions
    tileGrid: {
      flexDirection: "row",
      flexWrap: "wrap", // 3 tiles per row, then the next row
      paddingVertical: 10,
      borderRadius: radius.large,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      marginBottom: 18,
      ...cardShadow,
    },
    tile: {
      width: "33.33%", // a third of the row
      alignItems: "center",
      paddingVertical: 10,
      paddingHorizontal: 4,
    },
    tileIcon: {
      width: 56,
      height: 56,
      borderRadius: 16, // a soft rounded square (Stitch)
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 8,
    },
    countBubble: {
      position: "absolute",
      top: -6,
      right: -8,
      minWidth: 22,
      height: 22,
      borderRadius: 11,
      paddingHorizontal: 5,
      borderWidth: 2,
      borderColor: colors.card,
      alignItems: "center",
      justifyContent: "center",
    },
    countText: {
      fontSize: font(11),
      fontWeight: weight.bold,
      color: colors.white,
    },
    tileTitle: {
      fontSize: font(14),
      color: colors.text,
    },

    // Section titles
    sectionTitle: {
      fontSize: font(18),
      fontWeight: weight.semibold,
      color: colors.text,
      marginBottom: 10,
    },
    productsTitleRow: {
      flexDirection: "row",
      alignItems: "baseline",
      gap: 6,
      marginTop: 4,
    },
    sectionCount: {
      fontSize: font(14),
      color: colors.textMuted,
    },
    resultsTitle: {
      fontSize: font(13),
      color: colors.textMuted,
      marginBottom: 8,
      marginLeft: 4,
    },

    // Quick sell
    quickRow: {
      gap: 10,
      paddingBottom: 18,
      paddingHorizontal: 1, // room for the card outlines
    },
    quickCard: {
      width: 108,
      padding: 12,
      gap: 6,
      borderRadius: radius.large,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    quickSoldOut: {
      opacity: 0.45,
    },
    quickName: {
      fontSize: font(14),
      color: colors.text,
    },
    quickPrice: {
      fontSize: font(17),
      fontWeight: weight.bold,
      color: colors.green,
    },

    // Chips
    chipRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 12,
    },
    categoryRow: {
      gap: 8,
      marginBottom: 12,
    },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      minHeight: 40,
      paddingHorizontal: 14,
      borderRadius: 999, // a pill
    },
    chipText: {
      fontSize: font(14),
      fontWeight: weight.semibold,
    },
    chipCount: {
      minWidth: 22,
      paddingHorizontal: 6,
      paddingVertical: 1,
      borderRadius: 999,
      alignItems: "center",
    },
    chipCountText: {
      fontSize: font(12),
      fontWeight: weight.semibold,
    },
    empty: {
      fontSize: font(16),
      textAlign: "center",
      marginTop: 30,
      color: colors.textSoft,
    },

    // Product rows: together they look like one card
    rowCard: {
      paddingVertical: 12,
      paddingHorizontal: 14,
      backgroundColor: colors.card,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      borderColor: colors.border,
    },
    rowFirst: {
      borderTopWidth: 1,
      borderTopLeftRadius: radius.large,
      borderTopRightRadius: radius.large,
    },
    rowLast: {
      borderBottomWidth: 1,
      borderBottomLeftRadius: radius.large,
      borderBottomRightRadius: radius.large,
    },
    rowLine: {
      borderBottomWidth: 1,
      borderBottomColor: colors.divider,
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
      borderRadius: 12,
      marginRight: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    thumbLetters: {
      fontWeight: weight.semibold,
    },
    nameBox: {
      flex: 1,
    },
    name: {
      fontSize: font(16),
      color: colors.text,
    },
    infoRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginTop: 3,
    },
    price: {
      fontSize: font(17),
      fontWeight: weight.bold,
      color: colors.text,
    },
    plusButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.greyBg,
      alignItems: "center",
      justifyContent: "center",
      marginLeft: 8,
    },
    sellButton: {
      marginLeft: 8,
      minWidth: 64,
    },
    restockBox: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 10,
    },
    restockInput: {
      flex: 1,
      minHeight: 44,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: radius.medium,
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

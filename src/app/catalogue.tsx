import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { memo, useCallback, useDeferredValue, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { rememberProduct } from "@/peek";
import { FlatList, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import Animated from "react-native-reanimated";
import { listFade } from "@/motion";

import Badge from "@/components/Badge";
import EmptyState from "@/components/EmptyState";
import Icon from "@/components/Icon";
import SarryIcon from "@/components/SarryIcon";
import Toast from "@/components/Toast";
import ScreenTip from "@/components/ScreenTip";
import { categoryIcon } from "@/categoryIcon";
import { getAllProducts, getUsedCategories, Product, setProductPhoto } from "@/db";
import { photoUri, takeProductPhoto } from "@/photos";
import { cardShadow, Colors, fonts, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { sarryAlert } from "@/dialog";
import { productMatches } from "@/search";
import { isStoreCode } from "@/labels";
import { hasNoPrice, runSetPrices } from "@/askPrice";
import { waitForSaves } from "@/pendingSave";

// Each product without a photo gets the same soft color, picked from its name
function paleFor(colors: Colors, name: string): { background: string; color: string } {
  const pairs = [
    { background: colors.redBg, color: colors.red },
    { background: colors.yellowBg, color: colors.orange },
    { background: colors.blueBg, color: colors.blue },
    { background: colors.purpleBg, color: colors.purple },
    { background: colors.greenBg, color: colors.green },
  ];
  let sum = 0;
  for (let i = 0; i < name.length; i++) {
    sum = sum + name.charCodeAt(i);
  }
  return pairs[sum % pairs.length];
}

// One product card: the photo (big, square) on top, then name and price.
// No photo → a calm grey square with the category's icon in a soft colored
// circle (same color for the whole category), and a small 📷 button.
type CardProps = {
  product: Product;
  index: number;
  onTakePhoto: (product: Product) => void;
};

// memo: a card only redraws when its own product changes, not with the list
const ProductCard = memo(function ProductCard(props: CardProps) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const product = props.product;
  // true after the picture failed to load (e.g. a photo from another phone)
  const [broken, setBroken] = useState(false);
  const hasPhoto = product.photo !== null && !broken;
  // Colored by CATEGORY, not by name: a red tile shouldn't look like "low stock"
  const pale = paleFor(colors, product.category ?? product.name);

  const isLow = product.trackStock && product.stock <= product.lowStockLevel;
  const isSoldOut = product.trackStock && product.stock === 0;

  return (
    <Animated.View entering={listFade(props.index)} style={styles.card}>
      <Pressable
        onPress={() => {
          // The product screen draws this at once (no empty slide-in)
          rememberProduct(product);
          router.push({ pathname: "/product/[id]", params: { id: product.id } });
        }}
        accessibilityRole="button"
        accessibilityLabel={`${product.name}, ${formatPeso(product.price)}`}
      >
        {/* The picture: a square that fills the card's width */}
        <View style={[styles.photoBox, { backgroundColor: colors.greyBg }]}>
          {hasPhoto && product.photo !== null ? (
            <Image
              source={{ uri: photoUri(product.photo) }}
              style={styles.photo}
              resizeMode="cover"
              fadeDuration={0} // shows at once; a fade made the tiles look like skeleton boxes
              onError={() => setBroken(true)}
            />
          ) : (
            <View style={[styles.iconCircle, { backgroundColor: pale.background }]}>
              <SarryIcon name={categoryIcon(product.category)} size={font(44)} />
            </View>
          )}

          {/* Stock in the top-left corner */}
          <View style={styles.badgeCorner}>
            {!product.trackStock ? (
              <Badge text={t("home.loose")} tone="grey" />
            ) : isSoldOut ? (
              <Badge text={t("home.out")} tone="red" />
            ) : isLow ? (
              <Badge text={t("home.left", { count: product.stock })} tone="red" />
            ) : (
              <Badge text={t("home.left", { count: product.stock })} tone="green" />
            )}
          </View>

          {/* No photo yet: take one right here */}
          {!hasPhoto ? (
            <Pressable
              style={({ pressed }) => [styles.cameraButton, pressed ? styles.pressed : null]}
              onPress={() => props.onTakePhoto(product)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={`${t("catalogue.noPhoto")}: ${product.name}`}
            >
              <Icon name="add-a-photo" size={font(17)} color={colors.white} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={2}>
            {product.name}
          </Text>
          <View style={styles.priceRow}>
            <Text style={styles.price}>{product.price > 0 ? formatPeso(product.price) : t("priceAsk.setPrice")}</Text>
            {product.category !== null ? (
              <Text style={styles.category} numberOfLines={1}>
                {product.category}
              </Text>
            ) : null}
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
});

// This file is the route "/catalogue": every product as a big picture card,
// 2 per row, with search and category chips. For finding things by sight.
// Opened from Home: "See all ›" next to Inventory, and the Products tile.
export default function CatalogueScreen() {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();

  const [products, setProducts] = useState<Product[]>([]);
  // false until the first read is done: the "empty" message must never show
  // for a moment before the real list (that looked like a redraw)
  const [loaded, setLoaded] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  // null = All, "__low" / "__loose" / "__nobarcode", or a category name.
  // Starts on the chip Home's See all came from.
  const params = useLocalSearchParams<{ chip?: string }>();
  const [chip, setChip] = useState<string | null>(params.chip ?? null);
  const [toast, setToast] = useState<string | null>(null);

  async function load() {
    try {
      await waitForSaves(); // a save from Add / Edit may still be running
      setProducts(await getAllProducts(db));
      setCategories(await getUsedCategories(db));
    } catch (error) {
      console.log("Couldn't load the catalogue:", error);
    }
    setLoaded(true); // after a failure too: show the screen anyway
  }

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  // Camera → save the photo on that product → show it
  async function handleTakePhoto(product: Product) {
    try {
      const fileName = await takeProductPhoto();
      if (fileName === null) {
        return; // cancelled
      }
      await setProductPhoto(db, product.id, fileName);
      await load();
      setToast(t("catalogue.photoSaved"));
    } catch (error) {
      sarryAlert(t("catalogue.couldntSave"), String(error));
    }
  }

  // Search text first (it looks in ALL products), otherwise the chip.
  // Deferred: the box updates at once, the list follows when there's time.
  const deferredSearch = useDeferredValue(search);
  const searchText = deferredSearch.trim().toLowerCase();
  const shown = useMemo(
    () =>
      products.filter((product) => {
        if (searchText !== "") {
          return productMatches(product, searchText);
        }
        if (chip === "__low") {
          return product.trackStock && product.stock <= product.lowStockLevel;
        }
        if (chip === "__loose") {
          return !product.trackStock;
        }
        if (chip === "__nobarcode") {
          return product.barcode === null || product.barcode === "" || isStoreCode(product.barcode);
        }
        if (chip !== null) {
          return product.category === chip;
        }
        return true;
      }),
    [products, searchText, chip]
  );

  // The card's photo button: one function that never changes, so memo works.
  // The ref always holds the newest handleTakePhoto.
  const takePhotoRef = useRef(handleTakePhoto);
  takePhotoRef.current = handleTakePhoto;
  const onTakePhoto = useCallback((product: Product) => takePhotoRef.current(product), []);

  // A chip: green when chosen
  function chipView(key: string | null, label: string) {
    const active = chip === key;
    return (
      <Pressable
        key={key ?? "__all"}
        style={[styles.chip, active ? styles.chipOn : null]}
        onPress={() => setChip(active ? null : key)}
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
      >
        <Text style={[styles.chipText, active ? styles.chipTextOn : null]}>{label}</Text>
      </Pressable>
    );
  }

  // Products saved with "Price later" (price 0)
  const noPriceCount = products.filter(hasNoPrice).length;

  // Set prices: one popup after the other for every product without a price
  // (Save and next / Skip for now), then reload and say how it went
  async function handleSetPrices() {
    const result = await runSetPrices(products);
    await load();
    if (result.stopped) {
      return; // closed on purpose: no message needed
    }
    if (result.skipped === 0) {
      setToast(t("catalogue.allPriced"));
    } else {
      setToast(t("catalogue.stillNoPrice", { count: result.skipped }));
    }
  }

  const header = (
    <View>
      {/* Sarry's tip, the first time only. Inside the list (which has the
          side padding), so it scrolls away with the page */}
      <ScreenTip id="catalogue" />
      {/* "3 products have no price yet · Set prices": starts the round */}
      {noPriceCount > 0 ? (
        <Pressable
          style={styles.noPriceRow}
          onPress={handleSetPrices}
          accessibilityRole="button"
          accessibilityLabel={`${t("catalogue.noPriceCount", { count: noPriceCount })}. ${t("catalogue.setPrices")}`}
        >
          <View style={styles.noPriceDisc}>
            <SarryIcon name="price-check" size={font(20)} />
          </View>
          <Text style={[styles.noPriceText, styles.flex1]}>{t("catalogue.noPriceCount", { count: noPriceCount })}</Text>
          <Text style={styles.noPriceAction}>{t("catalogue.setPrices")}</Text>
          <Icon name="chevron-right" size={font(18)} color={colors.blue} />
        </Pressable>
      ) : null}
      <View style={styles.searchBar}>
        <Icon name="search" size={font(20)} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder={t("catalogue.search")}
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
          accessibilityLabel={t("catalogue.search")}
        />
        {search !== "" ? (
          <Pressable onPress={() => setSearch("")} hitSlop={8} accessibilityRole="button" accessibilityLabel={t("home.clearSearch")}>
            <Icon name="cancel" size={font(20)} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {searchText === "" ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {chipView(null, t("catalogue.all"))}
          {chipView("__low", t("catalogue.lowStock"))}
          {chipView("__loose", t("catalogue.loose"))}
          {chipView("__nobarcode", t("catalogue.noBarcode"))}
          {categories.map((name) => chipView(name, name))}
        </ScrollView>
      ) : null}
      <Text style={styles.count}>{t("catalogue.count", { count: shown.length })}</Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      <FlatList
        data={shown}
        keyExtractor={(item) => item.id.toString()}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={header}
        ListEmptyComponent={
          loaded ? <EmptyState icon="grid-outline" title={t("catalogue.empty")} message={t("catalogue.emptyMessage")} /> : null
        }
        renderItem={({ item, index }) => <ProductCard product={item} index={index} onTakePhoto={onTakePhoto} />}
        // A few at first, small batches, and enough drawn ahead that a fast
        // scroll shows blank space less often; far-off cards are let go
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        updateCellsBatchingPeriod={30}
        windowSize={11}
        removeClippedSubviews
      />
      <Toast message={toast} onHide={() => setToast(null)} />
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
    },
    noPriceRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      minHeight: 52,
      paddingHorizontal: 12,
      paddingVertical: 8,
      marginBottom: 10,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    noPriceDisc: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.yellowBg,
    },
    noPriceText: {
      fontSize: font(14),
      fontFamily: fonts.body,
      color: colors.text,
    },
    noPriceAction: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.blue,
    },
    flex1: {
      flex: 1,
    },
    content: {
      paddingHorizontal: 14,
      paddingTop: 4,
      paddingBottom: 32,
    },
    pressed: {
      opacity: 0.7,
    },
    searchBar: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: 46, // grows with Large / Extra large text
      paddingHorizontal: 12,
      gap: 8,
      borderRadius: radius.medium,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      marginBottom: 10,
    },
    searchInput: {
      flex: 1,
      fontSize: font(14),
      fontFamily: fonts.body,
      color: colors.text,
    },
    chipRow: {
      gap: 6,
      paddingBottom: 10,
    },
    chip: {
      minHeight: 30, // grows with Large / Extra large text
      paddingHorizontal: 12,
      justifyContent: "center",
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    chipOn: {
      backgroundColor: colors.green,
      borderColor: colors.green,
    },
    chipText: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    chipTextOn: {
      color: colors.white,
    },
    count: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginBottom: 8,
      marginLeft: 2,
    },
    row: {
      gap: 10,
    },
    card: {
      flex: 1,
      maxWidth: "48.5%", // the last card stays half width when the count is odd
      marginBottom: 10,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      overflow: "hidden", // the photo follows the rounded corners
      ...cardShadow,
    },
    photoBox: {
      width: "100%",
      aspectRatio: 1, // a square
      alignItems: "center",
      justifyContent: "center",
    },
    photo: {
      width: "100%",
      height: "100%",
    },
    iconCircle: {
      width: 76,
      height: 76,
      borderRadius: 38,
      alignItems: "center",
      justifyContent: "center",
    },
    badgeCorner: {
      position: "absolute",
      top: 8,
      left: 8,
    },
    // A small round 📷 in the corner (the big "Take photo" pill on every
    // card was noisy); hitSlop keeps it easy to tap
    cameraButton: {
      position: "absolute",
      top: 8,
      right: 8,
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(0, 0, 0, 0.45)",
    },
    info: {
      padding: 10,
    },
    name: {
      fontSize: font(13),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
    },
    priceRow: {
      flexDirection: "row",
      alignItems: "baseline",
      justifyContent: "space-between",
      gap: 6,
      marginTop: 4,
    },
    price: {
      fontSize: font(15),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
      color: colors.green,
    },
    category: {
      flexShrink: 1,
      fontSize: font(11),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
  });
}

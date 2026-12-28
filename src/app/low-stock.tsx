import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Pressable, Share, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import Button from "@/components/Button";
import EmptyState from "@/components/EmptyState";
import ProductPicker, { PickedItem } from "@/components/ProductPicker";
import ScreenTip, { useTipShowing } from "@/components/ScreenTip";
import SarrySays from "@/components/SarrySays";
import { daysSince, speedDaysOf } from "@/dates";
import { getFirstSaleDate, getLowStockProducts, getProductMovement, Product, restock, undoRestock } from "@/db";
import { keyTap } from "@/feedback";
import { presetPieces, presetText, RestockPreset, suggestRestock } from "@/packs";
import { showUndo } from "@/undo";
import { cardShadow, fonts, radius } from "@/theme";
import { Theme, useStyles } from "@/useTheme";
import { sarryAlert } from "@/dialog";
import { listFade, stackIn } from "@/motion";

// This file is the route "/low-stock": what's running low, with Restock
// right here (one product, or all of them at once).
export default function LowStockScreen() {
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const [products, setProducts] = useState<Product[]>([]);
  // false until the first read is done: "All good" must never show for a
  // moment before the real low-stock list
  const [loaded, setLoaded] = useState(false);
  // Pieces sold in the last 14 days: { productId: pieces }
  const [sold14, setSold14] = useState<Record<number, number>>({});
  // Over how many days those sales happened (a new store has fewer than 14)
  const [speedDays, setSpeedDays] = useState(14);
  const tipShowing = useTipShowing("lowStock");
  // The restock picker: open or not, and what's already picked in it
  const [pickerOpen, setPickerOpen] = useState(false);
  const [preset, setPreset] = useState<RestockPreset[]>([]);
  // True while a +1 is being saved (a ref changes at once, without a redraw)
  const savingRef = useRef(false);

  async function loadProducts() {
    try {
      const [loaded, movement, firstSale] = await Promise.all([
        getLowStockProducts(db),
        getProductMovement(db),
        getFirstSaleDate(db),
      ]);
      setSpeedDays(speedDaysOf(firstSale !== null ? daysSince(firstSale) : 0));
      const soldById: Record<number, number> = {};
      for (const row of movement) {
        soldById[row.id] = row.sold14;
      }
      setSold14(soldById);
      setProducts(loaded);
    } catch (error) {
      console.log("Couldn't load low-stock products:", error);
    }
    setLoaded(true); // after a failure too: show the screen anyway
  }

  // Reload every time this screen comes into view (see vault: useFocusEffect)
  useFocusEffect(
    useCallback(() => {
      loadProducts();
    }, [])
  );

  // At the recent selling speed, how long the shelf lasts, worked out like
  // Insights' "Running out soon". null = can't say (nothing sold lately, or
  // already out).
  function daysLeftText(product: Product): string | null {
    const sold = sold14[product.id] ?? 0;
    if (sold === 0 || product.stock === 0) {
      return null;
    }
    const days = Math.floor(product.stock / (sold / speedDays));
    return days < 1 ? t("lowStock.daysLeftToday") : t("lowStock.daysLeft", { count: days });
  }

  // One product → the picker with just that one picked
  function restockOne(product: Product) {
    setPreset([suggestRestock(product)]);
    setPickerOpen(true);
  }

  // The row's +1 button: restock the suggested amount at once (no picker),
  // with UNDO in case it was the wrong item or amount
  async function quickRestock(product: Product) {
    // A double tap restocks only once
    if (savingRef.current) {
      return;
    }
    savingRef.current = true;
    keyTap();
    const preset = suggestRestock(product);
    const pieces = presetPieces(product, preset);
    try {
      const restockId = await restock(db, product.id, pieces);
      await loadProducts(); // it leaves the list when it's stocked enough
      showUndo(
        t("lowStock.restocked", { name: product.name, amount: presetText(product, preset), pieces: pieces }),
        async () => {
          await undoRestock(db, restockId);
          await loadProducts();
        }
      );
    } catch (error) {
      sarryAlert(t("home.couldntRestock"), String(error));
    }
    savingRef.current = false;
  }

  // Every low product → all picked, each with its suggested amount
  function restockAll() {
    setPreset(products.map((product) => suggestRestock(product)));
    setPickerOpen(true);
  }

  async function handleRestockPicked(items: PickedItem[]) {
    setPickerOpen(false);
    try {
      let pieces = 0;
      const restockIds: number[] = [];
      for (const item of items) {
        restockIds.push(await restock(db, item.product.id, item.quantity)); // quantity is in pieces
        pieces = pieces + item.quantity;
      }
      await loadProducts(); // restocked products leave the list
      // A toast with UNDO, like the +1 button (was a popup you had to tap OK on)
      showUndo(t("home.addedToStockMessage", { pieces: t("home.piecesCount", { count: pieces }), count: items.length }), async () => {
        for (const restockId of restockIds) {
          await undoRestock(db, restockId);
        }
        await loadProducts();
      });
    } catch (error) {
      sarryAlert(t("home.couldntRestock"), String(error));
    }
  }

  // Send the list as a text message (Messenger, SMS...) for the supplier trip.
  // Share is built into React Native: it shares TEXT, no file needed.
  async function handleShare() {
    // One line per product, e.g. "- Coke Mismo: 1 left, buy 11" or "buy 2 cases"
    const lines = products.map((product) => {
      const left = product.stock === 0 ? t("lowStock.out") : t("home.left", { count: product.stock });
      const amount = presetText(product, suggestRestock(product)).replace("+", "");
      return t("lowStock.shareLine", { name: product.name, left: left, amount: amount });
    });
    const today = new Date().toLocaleDateString("en-PH", { month: "long", day: "numeric" });
    // "\n" = a new line inside the text
    const message = `${t("lowStock.shareTitle", { date: today })}\n${lines.join("\n")}`;

    try {
      await Share.share({ message: message });
    } catch (error) {
      sarryAlert(t("common.couldntShare"), String(error));
    }
  }

  return (
    <View style={styles.screen}>
      {/* Only when there's something to buy. These stay put at the top (the
          screen's main job); Sarry's tip + line scroll with the list below. */}
      {products.length > 0 ? (
        <View style={styles.topButtons}>
          <Button
            title={t("lowStock.restockAll", { count: products.length })}
            cartoon="restock"
            color="green"
            style={styles.flex1}
            onPress={restockAll}
          />
          <Button
            title={t("lowStock.share")}
            mIcon="share"
            color="blue"
            outline
            onPress={handleShare}
          />
        </View>
      ) : null}

      <FlatList
        data={products}
        keyExtractor={(item) => item.id.toString()}
        // Sarry's tip (first time only) and her line, inside the list so
        // they scroll away (above the list they stayed put and covered it)
        ListHeaderComponent={
          // Stack in: Sarry's line rises in first, then the rows
          <Animated.View entering={stackIn(0)}>
            {/* Not when nothing is low: "Everything is stocked." has its own Sarry */}
            {products.length > 0 ? <ScreenTip id="lowStock" /> : null}
            {/* One Sarry at a time: her line waits until the first-time tip is closed */}
            {products.length > 0 && tipShowing === false ? (
              <SarrySays pose="counting" size={52} text={t("sarrySays.lowCounted", { count: products.length })} />
            ) : null}
            {products.length > 0 ? <Text style={styles.hint}>{t("lowStock.quickHint")}</Text> : null}
          </Animated.View>
        }
        // Shown instead of the list when there are no items (once we know)
        ListEmptyComponent={loaded ? <EmptyState icon="checkmark-circle-outline" title={t("lowStock.allGood")} /> : null}
        renderItem={({ item, index }) => (
          // Tap the item = the picker (another amount); the button = +1 at once
          <Animated.View entering={listFade(index + 1)}>
          <Pressable
            style={({ pressed }) => [styles.row, pressed ? styles.pressed : null]}
            onPress={() => restockOne(item)}
            accessibilityRole="button"
            accessibilityLabel={t("lowStock.otherAmount", { name: item.name })}
          >
            <View style={styles.flex1}>
              <Text style={styles.name} numberOfLines={2}>
                {item.name}
              </Text>
              <Text style={styles.level}>
                <Text style={styles.stock}>{item.stock === 0 ? t("lowStock.out") : t("home.left", { count: item.stock })}</Text>
                {"  ·  "}
                {t("lowStock.alertAt", { count: item.lowStockLevel })}
              </Text>
              {daysLeftText(item) !== null ? <Text style={styles.level}>{daysLeftText(item)}</Text> : null}
            </View>
            <Button
              title={presetText(item, suggestRestock(item))}
              cartoon="restock"
              color="green"
              size="small"
              onPress={() => quickRestock(item)}
              accessibilityLabel={t("lowStock.quickLabel", {
                name: item.name,
                amount: presetText(item, suggestRestock(item)),
              })}
            />
          </Pressable>
          </Animated.View>
        )}
      />

      <ProductPicker
        visible={pickerOpen}
        mode="restock"
        preselect={preset}
        title={t("home.restockPickerTitle")}
        confirmLabel={t("home.restockPickerConfirm")}
        onCancel={() => setPickerOpen(false)}
        onConfirm={handleRestockPicked}
      />
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      padding: 16,
    },
    flex1: {
      flex: 1,
    },
    topButtons: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 12,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      marginBottom: 8,
      ...cardShadow,
    },
    name: {
      color: colors.text, // dark mode: never the default black
      fontSize: font(16),
      fontFamily: fonts.bodySemibold,
    },
    pressed: {
      opacity: 0.7,
    },
    hint: {
      fontSize: font(13),
      color: colors.textMuted,
      marginBottom: 8,
    },
    stock: {
      fontFamily: fonts.label,
      color: colors.red,
    },
    level: {
      fontSize: font(13),
      color: colors.textMuted,
      marginTop: 2,
    },
  });
}

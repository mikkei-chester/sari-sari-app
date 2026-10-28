import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import {
  addSnapPhoto,
  countLearnedSnapPhotos,
  archiveProduct,
  countStock,
  deleteSnapPhoto,
  getSnapPhotos,
  getLastCount,
  getProductById,
  LastCount,
  Product,
  restock,
  sell,
  setFavorite,
  SNAP_MAX,
  SNAP_MIN,
  SnapPhoto,
  unarchiveProduct,
} from "@/db";
import Badge from "@/components/Badge";
import Button from "@/components/Button";
import Card from "@/components/Card";
import EmptyState from "@/components/EmptyState";
import Icon from "@/components/Icon";
import SarryIcon from "@/components/SarryIcon";
import Input from "@/components/Input";
import KeyboardSafe from "@/components/KeyboardSafe";
import Money from "@/components/Money";
import { usePinGate } from "@/components/PinGate";
import ProductPicker, { PickedItem } from "@/components/ProductPicker";
import { categoryIcon } from "@/categoryIcon";
import { keyTap } from "@/feedback";
import { packBreakdown, RestockPreset, suggestRestock } from "@/packs";
import { photoUri, takeProductPhoto } from "@/photos";
import { saveSnapEmbedding, snapNeedsDevBuild } from "@/snap";
import { fonts, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { sarryAlert } from "@/dialog";
import { isStoreCode } from "@/labels";
import { showUndo } from "@/undo";

// This file is the route "/product/[id]".
// The [id] in the file name is a placeholder: "/product/3" opens this screen with id = "3".
export default function ProductDetailScreen() {
  const { colors, font, simpleMode } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  // Owner PIN: askPin(action) asks for the PIN first, if one is set
  const { askPin, pinModal } = usePinGate();

  // Read the [id] part of the address. It always comes as text.
  const params = useLocalSearchParams<{ id: string }>();
  const id = parseInt(params.id, 10);

  // `Product | null`: null while loading, or if the product doesn't exist
  const [product, setProduct] = useState<Product | null>(null);
  const [loaded, setLoaded] = useState(false);
  // How many to sell with the big Sell button
  const [quantity, setQuantity] = useState(1);
  // Loose items: the peso amount typed in "Sell by amount"
  const [amountText, setAmountText] = useState("");
  // The newest shelf count (null = never counted)
  const [lastCount, setLastCount] = useState<LastCount | null>(null);
  // Is the "count the shelf" box open, and what's typed in it
  const [counting, setCounting] = useState(false);
  const [countText, setCountText] = useState("");
  // Restock: the picker, with this product already picked
  const [restockPreset, setRestockPreset] = useState<RestockPreset[] | null>(null);
  // Reference photos for Snap to identify (loose / no-barcode items)
  const [snapPhotos, setSnapPhotos] = useState<SnapPhoto[]>([]);
  // How many photos Snap kept from sales of this product (learnFromSnap)
  const [learnedCount, setLearnedCount] = useState(0);

  async function loadProduct() {
    try {
      const found = await getProductById(db, id);
      setProduct(found);
      const count = await getLastCount(db, id);
      setLastCount(count);
      setSnapPhotos(await getSnapPhotos(db, id));
      setLearnedCount(await countLearnedSnapPhotos(db, id));
    } catch (error) {
      console.log("Couldn't load product:", error);
    }
    setLoaded(true);
  }

  useFocusEffect(
    useCallback(() => {
      loadProduct();
    }, [id])
  );

  // Snap photos: open the camera, save the picture as one more reference photo
  async function handleAddSnapPhoto() {
    try {
      const file = await takeProductPhoto();
      if (file === null) {
        return; // cancelled
      }
      const photoId = await addSnapPhoto(db, id, file);
      setSnapPhotos(await getSnapPhotos(db, id));
      // Sarry Dev: read the photo with the Snap model now, in the background
      // (no await: the screen doesn't wait). In Expo Go it's read later,
      // the first time Snap is used.
      if (!snapNeedsDevBuild()) {
        saveSnapEmbedding(db, photoId, file).catch((error) => {
          console.log("Couldn't read the Snap photo:", error);
        });
      }
    } catch (error) {
      sarryAlert(t("snap.couldntSave"), String(error));
    }
  }

  // Tap a Snap photo: it's removed at once, with Undo in the toast
  async function handleRemoveSnapPhoto(photo: SnapPhoto) {
    try {
      await deleteSnapPhoto(db, photo.id);
      setSnapPhotos(await getSnapPhotos(db, id));
      showUndo(t("snap.removed"), async () => {
        await addSnapPhoto(db, id, photo.file);
        setSnapPhotos(await getSnapPhotos(db, id));
      });
    } catch (error) {
      sarryAlert(t("snap.couldntSave"), String(error));
    }
  }

  // – and + buttons. Never below 1.
  function decreaseQuantity() {
    if (quantity > 1) {
      setQuantity(quantity - 1);
    }
  }

  // Never more than what's in stock (loose items have no limit)
  function increaseQuantity() {
    if (product === null) {
      return;
    }
    if (!product.trackStock || quantity < product.stock) {
      setQuantity(quantity + 1);
    }
  }

  // Loose items only: sell for a typed peso amount (e.g. ice ₱10)
  async function handleSellAmount() {
    if (product === null) {
      return;
    }
    const amount = parseFloat(amountText);
    if (isNaN(amount) || amount <= 0) {
      sarryAlert(t("product.invalidAmount"), t("product.invalidAmountMessage"));
      return;
    }

    try {
      // quantity 1, price = the typed amount (see `amount?` in db.ts sell)
      await sell(db, product, 1, amount);
      setAmountText("");
      sarryAlert(t("product.sold"), t("product.soldAmount", { name: product.name, amount: formatPeso(amount) }));
      await loadProduct();
    } catch (error) {
      sarryAlert(t("product.couldntSell"), String(error));
    }
  }

  async function handleSell() {
    if (product === null) {
      return;
    }
    keyTap();
    try {
      await sell(db, product, quantity);
      setQuantity(1); // ready for the next customer
      await loadProduct(); // show the new stock
    } catch (error) {
      sarryAlert(t("product.couldntSell"), String(error));
    }
  }

  async function handleSaveCount() {
    const counted = parseInt(countText, 10);
    if (isNaN(counted) || counted < 0) {
      sarryAlert(t("product.invalidCount"), t("product.invalidCountMessage"));
      return;
    }

    try {
      const difference = await countStock(db, id, counted);
      setCounting(false);
      setCountText("");
      await loadProduct();

      // Tell what the count found
      if (difference < 0) {
        sarryAlert(t("product.countSaved"), t("product.countMissing", { count: -difference }));
      } else if (difference > 0) {
        sarryAlert(t("product.countSaved"), t("product.countExtra", { count: difference }));
      } else {
        sarryAlert(t("product.countSaved"), t("product.countMatches"));
      }
    } catch (error) {
      sarryAlert(t("product.couldntSaveCount"), String(error));
    }
  }

  // ☆ / ★: in or out of "Quick sell" on Home
  async function toggleFavorite() {
    if (product === null) {
      return;
    }
    try {
      await setFavorite(db, product.id, !product.favorite);
      await loadProduct(); // the star changes
    } catch (error) {
      sarryAlert(t("product.couldntSave"), String(error));
    }
  }

  // Restock this product: the picker opens with it picked (suggested amount)
  async function handleRestockPicked(items: PickedItem[]) {
    setRestockPreset(null);
    try {
      for (const item of items) {
        await restock(db, item.product.id, item.quantity); // quantity is in pieces
      }
      await loadProduct();
    } catch (error) {
      sarryAlert(t("home.couldntRestock"), String(error));
    }
  }

  // Remove = hide it (past sales are kept). No "sure?": the toast's UNDO
  // brings it back and opens it again. (Also in More → Removed products.)
  async function handleRemove() {
    const name = product !== null ? product.name : "";
    try {
      await archiveProduct(db, id);
      router.back(); // back to the list, which reloads without this product
      showUndo(t("undo.removed", { name: name }), async () => {
        await unarchiveProduct(db, id);
        router.push({ pathname: "/product/[id]", params: { id: id } });
      });
    } catch (error) {
      sarryAlert(t("product.couldntRemove"), String(error));
    }
  }

  // Still loading: show nothing yet
  if (!loaded) {
    return null;
  }

  if (product === null) {
    return (
      <View style={styles.screen}>
        <EmptyState icon="alert-circle-outline" title={t("product.notFound")} />
      </View>
    );
  }

  // Loose items (trackStock false) are never low or sold out
  const isLow = product.trackStock && product.stock <= product.lowStockLevel;
  // No factory barcode (none, or only our printed label code): found by eye,
  // so it gets the label button and the Snap photos card
  const needsSnap = product.barcode === null || product.barcode === "" || isStoreCode(product.barcode);
  const isSoldOut = product.trackStock && product.stock === 0;
  const total = product.price * quantity;

  // Text for the last count, e.g. "2026-10-18 14:05 · 3 missing"
  let lastCountText = t("product.never");
  if (lastCount !== null) {
    const diff = lastCount.counted - lastCount.expected;
    let diffText = t("product.matched");
    if (diff < 0) {
      diffText = t("product.missing", { count: -diff });
    } else if (diff > 0) {
      diffText = t("product.extra", { count: diff });
    }
    // .slice(0, 16) keeps "2026-10-18 14:05" (drops the seconds)
    lastCountText = `${lastCount.countedAt.slice(0, 16)} · ${diffText}`;
  }

  return (
    // ScrollView: the screen is long, and the boxes need room for the keyboard
    <KeyboardSafe>
      <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
        {/* Puts the product's name in the header at the top */}
        {/* The ☆ at the top right: tap to put the product in "Quick sell" on Home */}
        <Stack.Screen
          options={{
            title: product.name,
            headerRight: () => (
              <Pressable
                onPress={toggleFavorite}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={product.favorite ? t("product.unfavorite") : t("product.favorite")}
              >
                <Icon name={product.favorite ? "star" : "star-outline"} size={26} color={product.favorite ? colors.yellow : colors.textMuted} />
              </Pressable>
            ),
          }}
        />

        {/* ── Top card: the photo (or category icon), name, price, badges ── */}
        <Card style={styles.topCard}>
          {product.photo !== null ? (
            <Image source={{ uri: photoUri(product.photo) }} style={styles.photo} />
          ) : (
            <View style={styles.photoEmpty}>
              <SarryIcon name={categoryIcon(product.category)} size={60} />
            </View>
          )}
          <Text style={styles.name}>{product.name}</Text>
          <Money value={product.price} size={28} color={colors.green} smallCents />
          <View style={styles.badgeRow}>
            {!product.trackStock ? (
              <Badge text={t("product.loose")} tone="grey" />
            ) : isSoldOut ? (
              <Badge text={t("product.outOfStock")} tone="red" />
            ) : isLow ? (
              <Badge text={t("product.leftLow", { count: product.stock })} tone="red" />
            ) : (
              <Badge text={t("product.inStock", { count: product.stock })} tone="green" />
            )}
            {product.category !== null ? <Badge text={product.category} tone="grey" /> : null}
            {product.barcode !== null ? (
              <View style={styles.barcodeChip}>
                <Icon name="barcode-reader" size={font(14)} color={colors.textSoft} />
                <Text style={styles.barcodeText}>{product.barcode}</Text>
              </View>
            ) : null}
          </View>
        </Card>

        {/* ── Sell ── */}
        <Card>
          <Text style={styles.cardTitle}>{t("product.sellTitle")}</Text>
          <View style={styles.quantityRow}>
            <Pressable
              style={({ pressed }) => [styles.quantityButton, pressed ? styles.pressed : null]}
              onPress={decreaseQuantity}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={t("home.less")}
            >
              <Icon name="remove" size={font(26)} color={colors.textSoft} />
            </Pressable>
            <Text style={styles.quantity}>{quantity}</Text>
            <Pressable
              style={({ pressed }) => [styles.quantityButton, styles.quantityPlus, pressed ? styles.pressed : null]}
              onPress={increaseQuantity}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={t("home.more")}
            >
              <Icon name="add" size={font(26)} color={colors.green} />
            </Pressable>
          </View>
          <Button
            title={isSoldOut ? t("product.outOfStock") : t("home.sellQty", { count: quantity, price: formatPeso(total) })}
            mIcon="point-of-sale"
            color="green"
            size="big"
            disabled={isSoldOut}
            onPress={handleSell}
          />

          {/* Loose items can also be sold by peso amount (ice ₱10) */}
          {!product.trackStock ? (
            <View style={styles.amountRow}>
              <Input
                label={t("product.sellByAmount")}
                prefix="₱"
                placeholder="10"
                keyboardType="decimal-pad"
                value={amountText}
                onChangeText={setAmountText}
                containerStyle={styles.flex1}
              />
              <Button title={t("product.sellShort")} color="green" style={styles.amountButton} onPress={handleSellAmount} />
            </View>
          ) : null}
        </Card>

        {/* ── Stock and money: tiles ── */}
        <Card>
          <Text style={styles.cardTitle}>{product.trackStock ? t("product.stockTitle") : t("product.moneyTitle")}</Text>
          <View style={styles.statRow}>
            {product.trackStock ? (
              <View style={[styles.stat, { backgroundColor: isLow ? colors.redBg : colors.greenBg }]}>
                <Text style={styles.statLabel}>{t("product.statStock")}</Text>
                <Text style={[styles.statValue, { color: isLow ? colors.red : colors.green }]}>{product.stock}</Text>
                {/* Bought by the pack: how many full packs that is */}
                {packBreakdown(product.stock, product.packName, product.packSize) !== null ? (
                  <Text style={styles.statSub}>{packBreakdown(product.stock, product.packName, product.packSize)}</Text>
                ) : null}
              </View>
            ) : null}
            {product.trackStock ? (
              <View style={[styles.stat, { backgroundColor: colors.greyBg }]}>
                <Text style={styles.statLabel}>{t("product.statAlert")}</Text>
                <Text style={styles.statValue}>{product.lowStockLevel}</Text>
              </View>
            ) : null}
            {simpleMode ? null : (
              <View style={[styles.stat, { backgroundColor: colors.blueBg }]}>
                <Text style={styles.statLabel}>{t("product.statTubo")}</Text>
                <Text style={[styles.statValue, { color: colors.blue }]} numberOfLines={1} adjustsFontSizeToFit>
                  {product.cost !== null ? formatPeso(product.price - product.cost) : "—"}
                </Text>
              </View>
            )}
          </View>
          {!simpleMode ? (
            <Text style={styles.small}>
              {product.cost !== null ? t("product.costEach", { amount: formatPeso(product.cost) }) : t("product.noCost")}
            </Text>
          ) : null}
          {!product.trackStock ? <Text style={styles.small}>{t("product.looseNote")}</Text> : null}

          {/* Restock + count the shelf */}
          {product.trackStock ? (
            <>
              <Text style={styles.small}>{t("product.lastCount", { text: lastCountText })}</Text>
              {counting ? (
                <View style={styles.amountRow}>
                  <Input
                    label={t("product.countLabel")}
                    placeholder="0"
                    keyboardType="number-pad"
                    autoFocus
                    value={countText}
                    onChangeText={setCountText}
                    containerStyle={styles.flex1}
                  />
                  <Button title={t("product.save")} color="blue" style={styles.amountButton} onPress={handleSaveCount} />
                  <Button title="" icon="close" color="grey" outline style={styles.amountButton} onPress={() => setCounting(false)} />
                </View>
              ) : (
                <View style={styles.stockButtons}>
                  <Button
                    title={t("product.restock")}
                    mIcon="inventory-2"
                    color="green"
                    outline
                    size="small"
                    style={styles.flex1}
                    onPress={() => setRestockPreset([suggestRestock(product)])}
                  />
                  <Button
                    title={t("product.countShelf")}
                    mIcon="fact-check"
                    color="blue"
                    outline
                    size="small"
                    style={styles.flex1}
                    onPress={() => setCounting(true)}
                  />
                </View>
              )}
            </>
          ) : null}
        </Card>

        {/* No factory barcode: reference photos for Snap to identify */}
        {needsSnap ? (
          <Card>
            <Text style={styles.cardTitle}>
              {t("snap.title", { count: snapPhotos.length, max: SNAP_MAX })}
            </Text>
            <Text style={styles.small}>
              {snapPhotos.length < SNAP_MIN ? t("snap.hintFew", { min: SNAP_MIN }) : t("snap.hintEnough")}
            </Text>
            <View style={styles.snapRow}>
              {snapPhotos.map((photo) => (
                <Pressable
                  key={photo.id}
                  onPress={() => handleRemoveSnapPhoto(photo)}
                  accessibilityRole="button"
                  accessibilityLabel={t("snap.remove")}
                >
                  <Image source={{ uri: photoUri(photo.file) }} style={styles.snapThumb} />
                </Pressable>
              ))}
              {snapPhotos.length < SNAP_MAX ? (
                <Pressable
                  style={({ pressed }) => [styles.snapThumb, styles.snapAdd, pressed ? styles.snapPressed : null]}
                  onPress={handleAddSnapPhoto}
                  accessibilityRole="button"
                  accessibilityLabel={t("snap.add")}
                >
                  <SarryIcon name="camera" size={font(24)} />
                  <Text style={styles.snapAddText}>{t("snap.add")}</Text>
                </Pressable>
              ) : null}
            </View>
            {snapPhotos.length > 0 ? <Text style={styles.small}>{t("snap.tapToRemove")}</Text> : null}
            {learnedCount > 0 ? <Text style={styles.small}>{t("snap.learned", { count: learnedCount })}</Text> : null}
          </Card>
        ) : null}

        {/* No barcode (or one of our label codes): print a label for it */}
        {needsSnap ? (
          <Button
            title={t("labels.makeLabel")}
            mIcon="qr-code-2"
            color="green"
            outline
            style={styles.labelButton}
            onPress={() => router.push({ pathname: "/labels", params: { id: product.id } })}
          />
        ) : null}

        {/* ── Edit / Remove (need the owner PIN if one is set) ── */}
        <View style={styles.actionRow}>
          <Button
            title={t("product.edit")}
            mIcon="edit"
            color="blue"
            outline
            style={styles.flex1}
            onPress={() => askPin(() => router.push({ pathname: "/edit/[id]", params: { id: product.id } }))}
          />
          <Button
            title={t("product.remove")}
            mIcon="delete"
            color="red"
            outline
            style={styles.flex1}
            onPress={() => askPin(handleRemove)}
          />
        </View>

        <ProductPicker
          visible={restockPreset !== null}
          mode="restock"
          preselect={restockPreset ?? undefined}
          title={t("home.restockPickerTitle")}
          confirmLabel={t("home.restockPickerConfirm")}
          onCancel={() => setRestockPreset(null)}
          onConfirm={handleRestockPicked}
        />
        {pinModal}
      </ScrollView>
    </KeyboardSafe>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      padding: 14,
      paddingBottom: 32,
      gap: 12,
    },
    flex1: {
      flex: 1,
    },
    pressed: {
      opacity: 0.7,
    },
    topCard: {
      alignItems: "center",
      gap: 6,
    },
    photo: {
      width: 160,
      height: 160,
      borderRadius: radius.large,
      marginBottom: 4,
    },
    photoEmpty: {
      width: 104,
      height: 104,
      borderRadius: 28,
      backgroundColor: colors.greenBg,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 4,
    },
    name: {
      fontSize: font(20),
      fontFamily: fonts.title,
      color: colors.text,
      textAlign: "center",
    },
    badgeRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "center",
      alignItems: "center",
      gap: 6,
      marginTop: 4,
    },
    barcodeChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingVertical: 3,
      paddingHorizontal: 8,
      borderRadius: 999,
      backgroundColor: colors.greyBg,
    },
    barcodeText: {
      fontSize: font(12),
      fontFamily: fonts.bodyMedium,
      color: colors.textSoft,
    },
    cardTitle: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.text,
      marginBottom: 10,
    },
    quantityRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 24,
      marginBottom: 14,
    },
    quantityButton: {
      width: 56,
      height: 56,
      borderRadius: 16,
      backgroundColor: colors.greyBg,
      alignItems: "center",
      justifyContent: "center",
    },
    quantityPlus: {
      backgroundColor: colors.greenBg,
    },
    quantity: {
      minWidth: 56,
      textAlign: "center",
      fontSize: font(32),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
      color: colors.text,
    },
    snapRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginTop: 10,
    },
    snapThumb: {
      width: 72,
      height: 72,
      borderRadius: radius.medium,
      backgroundColor: colors.greyBg,
    },
    snapAdd: {
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: colors.border,
    },
    snapPressed: {
      opacity: 0.7,
    },
    snapAddText: {
      fontSize: font(11),
      fontFamily: fonts.label,
      color: colors.textSoft,
      marginTop: 2,
    },
    amountRow: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: 8,
      marginTop: 14,
    },
    amountButton: {
      marginBottom: 2,
    },
    statRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 8,
    },
    stat: {
      flex: 1,
      alignItems: "center",
      paddingVertical: 10,
      paddingHorizontal: 6,
      borderRadius: radius.medium,
    },
    statLabel: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    statValue: {
      fontSize: font(22),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
      color: colors.text,
    },
    statSub: {
      fontSize: font(11),
      fontFamily: fonts.body,
      color: colors.textSoft,
      marginTop: 2,
    },
    small: {
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginTop: 4,
    },
    stockButtons: {
      flexDirection: "row",
      gap: 8,
      marginTop: 12,
    },
    labelButton: {
      marginBottom: 10,
    },
    actionRow: {
      flexDirection: "row",
      gap: 8,
    },
  });
}

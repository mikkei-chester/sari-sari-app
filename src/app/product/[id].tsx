import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import {
  archiveProduct,
  countStock,
  getAllSnapTrust,
  getLastCount,
  getPriceChanges,
  getProductById,
  getPulledBatches,
  getRestockBatches,
  getSnapPhotos,
  LastCount,
  PriceChange,
  PriceChangeSource,
  Product,
  pullOut,
  restock,
  sell,
  setFavorite,
  takeForHome,
  unarchiveProduct,
  sellPack,
  undoPullOut,
  undoRestock,
  undoSale,
} from "@/db";
import Button from "@/components/Button";
import Card from "@/components/Card";
import SnapPhotosCard from "@/components/SnapPhotosCard";
import EmptyState from "@/components/EmptyState";
import Icon from "@/components/Icon";
import SarryIcon from "@/components/SarryIcon";
import Input from "@/components/Input";
import KeyboardSafe from "@/components/KeyboardSafe";
import PressableScale from "@/components/PressableScale";
import Sheet from "@/components/Sheet";
import Money from "@/components/Money";
import { usePinGate } from "@/components/PinGate";
import ProductPicker, { PickedItem } from "@/components/ProductPicker";
import RepeatPressable from "@/components/RepeatPressable";
import SarrySays from "@/components/SarrySays";
import { categoryIcon } from "@/categoryIcon";
import { keyTap } from "@/feedback";
import { packBreakdown, packWord, RestockPreset, suggestRestock } from "@/packs";
import { photoUri } from "@/photos";
import { CartoonIconName } from "@/icons/cartoonIcons";
import { cardShadow, fonts, formatPeso, parseCount, parsePeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { sarryAlert } from "@/dialog";
import { askPrice, hasNoPrice } from "@/askPrice";
import { isStoreCode } from "@/labels";
import { EARN_PICKS, snapNeedsDevBuild } from "@/snap";
import { showUndo } from "@/undo";
import { waitForSaves } from "@/pendingSave";
import { expiryStatus, NextExpiry, nextToExpire } from "@/expiry";
import { promiseDateLabel } from "@/promise";
import { peekProduct, rememberProduct } from "@/peek";
import { dayTitle } from "@/dates";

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

  // The product as the last screen saw it (Home, Catalogue, Scan...), or null.
  // `useState(() => ...)`: the function runs only on the first draw.
  const [peeked] = useState(() => peekProduct(id));
  // `Product | null`: null while loading, or if the product doesn't exist.
  // Starts as the peeked one, so the screen slides in already drawn.
  const [product, setProduct] = useState<Product | null>(peeked);
  // Snap's progress with this product (null = no Snap photos yet)
  const [snapStatus, setSnapStatus] = useState<{ picks: number } | null>(null);
  // Expiry dates: the batch on the shelf that expires first (null = no date)
  const [nextExpiry, setNextExpiry] = useState<NextExpiry | null>(null);
  // The "Pull out expired" sheet: open or not, what's typed, a wrong number
  const [pulling, setPulling] = useState(false);
  const [pullText, setPullText] = useState("");
  const [pullBad, setPullBad] = useState<{ message: string; count: number } | null>(null);
  // The "Kuha sa tindahan" sheet (the family takes some): same three things
  const [taking, setTaking] = useState(false);
  const [takeText, setTakeText] = useState("1");
  const [takeBad, setTakeBad] = useState<{ message: string; count: number } | null>(null);
  // True while a take is being saved, so a double tap takes only once.
  // A ref, not state: it changes at once, without waiting for a redraw.
  const takeSavingRef = useRef(false);
  // Already "loaded" when we have a peeked product to draw; the real read
  // below still runs and replaces it
  const [loaded, setLoaded] = useState(peeked !== null);
  // How many to sell with the big Sell button
  const [quantity, setQuantity] = useState(1);
  // Loose items: the peso amount typed in "Sell by amount"
  const [amountText, setAmountText] = useState("");
  // The newest shelf count (null = never counted)
  const [lastCount, setLastCount] = useState<LastCount | null>(null);
  // Is the "count the shelf" box open, and what's typed in it
  const [counting, setCounting] = useState(false);
  // Is the Photos for Snap sheet open?
  const [snapOpen, setSnapOpen] = useState(false);
  // Price changes, newest first (empty = the "Price changes ›" link is hidden)
  const [priceChanges, setPriceChanges] = useState<PriceChange[]>([]);
  // Is the Price changes sheet open?
  const [changesOpen, setChangesOpen] = useState(false);
  const [countText, setCountText] = useState("");
  // A wrong amount / count: the box shakes and says why (no popup)
  const [amountBad, setAmountBad] = useState<{ message: string; count: number } | null>(null);
  const [countBad, setCountBad] = useState<{ message: string; count: number } | null>(null);
  // Restock: the picker, with this product already picked
  const [restockPreset, setRestockPreset] = useState<RestockPreset[] | null>(null);
  // After a restock that raised the puhunan: Sarry's nudge (null = hidden).
  // loss = true when the puhunan is at or above the selling price (red words)
  const [costNudge, setCostNudge] = useState<{ text: string; loss: boolean } | null>(null);

  async function loadProduct() {
    try {
      // A save from the Edit screen may still be running: wait, then read
      await waitForSaves();
      const found = await getProductById(db, id);
      setProduct(found);
      // Next time this screen opens, it can draw at once
      if (found !== null) {
        rememberProduct(found);
      }
      const count = await getLastCount(db, id);
      setLastCount(count);
      const changes = await getPriceChanges(db, id);
      setPriceChanges(changes);
      // Snap: does it have photos, and how many right picks in a row?
      const snapPhotos = await getSnapPhotos(db, id);
      const trust = await getAllSnapTrust(db);
      setSnapStatus(snapPhotos.length > 0 ? { picks: trust[id] ?? 0 } : null);
      // Expiry: only products with stock to count (loose items have none)
      if (found !== null && found.trackStock) {
        const batches = await getRestockBatches(db, id);
        const pulled = await getPulledBatches(db, id);
        setNextExpiry(nextToExpire(found.stock, batches, pulled));
      } else {
        setNextExpiry(null);
      }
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

  // – and + buttons. Never below 1. setQuantity((current) => ...) starts
  // from the NEWEST number: holding the button calls this again and again.
  function decreaseQuantity() {
    setQuantity((current) => (current > 1 ? current - 1 : current));
  }

  // Never more than what's in stock (loose items have no limit)
  function increaseQuantity() {
    if (product === null) {
      return;
    }
    const limit = product.trackStock ? product.stock : Infinity;
    setQuantity((current) => (current < limit ? current + 1 : current));
  }

  // Loose items only: sell for a typed peso amount (e.g. ice ₱10)
  async function handleSellAmount() {
    if (product === null) {
      return;
    }
    const amount = parsePeso(amountText);
    if (isNaN(amount) || amount <= 0) {
      setAmountBad((before) => ({ message: t("product.invalidAmountMessage"), count: before === null ? 1 : before.count + 1 }));
      return;
    }

    keyTap();
    try {
      // quantity 1, price = the typed amount (see `amount?` in db.ts sell)
      const saleId = await sell(db, product, 1, amount);
      setAmountText("");
      await loadProduct();
      // A toast with UNDO, like Home (was a popup you had to tap OK on)
      if (saleId !== null) {
        offerUndo(saleId, 1, t("product.soldAmount", { name: product.name, amount: formatPeso(amount) }));
      }
    } catch (error) {
      sarryAlert(t("product.couldntSell"), String(error));
    }
  }

  async function handleSell() {
    if (product === null) {
      return;
    }
    // "Price later" product: ask the price first, never sell for ₱0
    let toSell = product;
    if (hasNoPrice(product)) {
      const ready = await askPrice(product);
      if (ready === null) {
        return;
      }
      toSell = ready;
    }
    keyTap();
    try {
      const saleId = await sell(db, toSell, quantity);
      const sold = quantity;
      setQuantity(1); // ready for the next customer
      await loadProduct(); // show the new stock
      // Say it worked, with UNDO (before, nothing said the sale went through)
      if (saleId !== null) {
        offerUndo(
          saleId,
          sold,
          t("home.soldManyToast", { quantity: sold, name: product.name, price: formatPeso(toSell.price * sold) })
        );
      } else {
        sarryAlert(t("counter.outOfStock", { name: product.name }));
      }
    } catch (error) {
      sarryAlert(t("product.couldntSell"), String(error));
    }
  }

  // "Set price" (a "Price later" product): the same popup as when selling
  async function handleSetPrice() {
    if (product === null) {
      return;
    }
    const ready = await askPrice(product);
    if (ready !== null) {
      await loadProduct();
    }
  }

  // "Sell 1 pack": the whole pack at its pack price (sellPack in db.ts)
  async function handleSellPack() {
    if (product === null || product.packPrice === null || product.packName === null || product.packSize === null) {
      return;
    }
    keyTap();
    const pack = packWord(product.packName, 1);
    try {
      const saleId = await sellPack(db, product);
      await loadProduct();
      if (saleId !== null) {
        offerUndo(
          saleId,
          product.packSize,
          t("home.soldPackToast", { pack: pack, name: product.name, price: formatPeso(product.packPrice) })
        );
      } else {
        sarryAlert(t("counter.outOfStock", { name: product.name }));
      }
    } catch (error) {
      sarryAlert(t("product.couldntSell"), String(error));
    }
  }

  // The "Sold …  UNDO" toast (src/undo.ts). UNDO puts the stock back and
  // deletes that sale, then shows the product again.
  function offerUndo(saleId: number, quantity: number, message: string) {
    if (product === null) {
      return;
    }
    const sale = { id: saleId, productId: product.id, productName: product.name, quantity: quantity };
    showUndo(message, async () => {
      await undoSale(db, sale);
      await loadProduct();
    });
  }

  async function handleSaveCount() {
    const counted = parseCount(countText);
    if (isNaN(counted) || counted < 0) {
      setCountBad((before) => ({ message: t("product.invalidCountMessage"), count: before === null ? 1 : before.count + 1 }));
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
    // Optimistic: the star changes at once; if saving fails, it goes back
    const before = product;
    setProduct({ ...product, favorite: !product.favorite });
    try {
      await setFavorite(db, before.id, !before.favorite);
    } catch (error) {
      setProduct(before);
      sarryAlert(t("product.couldntSave"), String(error));
    }
  }

  // Pull out expired: the box starts with how many of that batch we think are left
  function openPullOut() {
    setPullText(nextExpiry !== null ? String(nextExpiry.left) : "");
    setPullBad(null);
    setPulling(true);
  }

  async function handleSavePullOut() {
    if (product === null || nextExpiry === null) {
      return;
    }
    const pieces = parseCount(pullText);
    if (isNaN(pieces) || pieces < 1 || pieces > product.stock) {
      setPullBad((before) => ({ message: t("expiry.pullBad", { max: product.stock }), count: before === null ? 1 : before.count + 1 }));
      return;
    }
    try {
      const pullOutId = await pullOut(db, id, pieces, nextExpiry.date);
      setPulling(false);
      await loadProduct();
      // Say what happened, with the loss in pesos when the puhunan is known
      let message = t("expiry.pulledToast", { count: pieces });
      if (product.cost !== null) {
        message = t("expiry.pulledToastLoss", { count: pieces, amount: formatPeso(product.cost * pieces) });
      }
      showUndo(message, async () => {
        await undoPullOut(db, pullOutId);
        await loadProduct();
      });
    } catch (error) {
      sarryAlert(t("expiry.couldntPull"), String(error));
    }
  }

  // Kuha sa tindahan: the box starts at 1 (most of the time it's one piece)
  function openTake() {
    setTakeText("1");
    setTakeBad(null);
    setTaking(true);
  }

  async function handleSaveTake() {
    // `!taking`: a second tap while the sheet closes, it's already saved
    if (product === null || !taking || takeSavingRef.current) {
      return;
    }
    const pieces = parseCount(takeText);
    if (isNaN(pieces) || pieces < 1 || pieces > product.stock) {
      setTakeBad((before) => ({ message: t("kuha.bad", { max: product.stock }), count: before === null ? 1 : before.count + 1 }));
      return;
    }
    takeSavingRef.current = true;
    try {
      const takeId = await takeForHome(db, id, pieces);
      setTaking(false);
      await loadProduct();
      showUndo(t("kuha.toast", { count: pieces, name: product.name }), async () => {
        await undoPullOut(db, takeId); // the same table as expired pieces
        await loadProduct();
      });
    } catch (error) {
      sarryAlert(t("kuha.couldntSave"), String(error));
    }
    takeSavingRef.current = false;
  }

  // Restock this product: the picker opens with it picked (suggested amount)
  // expiresOn = the date from the picker's "Expires" row, or null (No date)
  // newCost = the new puhunan per piece, or undefined when it stayed the same
  async function handleRestockPicked(items: PickedItem[], expiresOn: string | null, newCost?: number) {
    setRestockPreset(null);
    if (product === null) {
      return;
    }
    // Remember the puhunan BEFORE the restock: Undo puts it back, and the
    // nudge compares the new one with it
    const oldCost = product.cost;
    try {
      const restockIds: number[] = [];
      let pieces = 0;
      for (const item of items) {
        // quantity is in pieces; the new puhunan only for this product
        const itemCost = item.product.id === id ? newCost : undefined;
        restockIds.push(await restock(db, item.product.id, item.quantity, itemCost, expiresOn));
        pieces = pieces + item.quantity;
      }
      await loadProduct();
      // Say it worked, with UNDO (before, only the number changed)
      showUndo(t("home.addedToStockMessage", { pieces: t("home.piecesCount", { count: pieces }), count: items.length }), async () => {
        for (const restockId of restockIds) {
          // Only when the puhunan changed: also put the old one back
          await undoRestock(db, restockId, newCost !== undefined ? oldCost : undefined);
        }
        setCostNudge(null);
        await loadProduct();
      });
      if (newCost !== undefined) {
        setCostNudge(costNudgeFor(oldCost, newCost, product.price));
      }
    } catch (error) {
      sarryAlert(t("home.couldntRestock"), String(error));
    }
  }

  // Sarry's words after the puhunan changed at a restock, or null when
  // there's nothing to say (it went down, and the tubo is still fine)
  function costNudgeFor(oldCost: number | null, newCost: number, price: number): { text: string; loss: boolean } | null {
    const hasPrice = price > 0; // price 0 = "Price later", nothing to compare
    // At or above the selling price: every sale loses money (red)
    if (hasPrice && newCost > price + 0.005) {
      return {
        text: t("product.costUpLoss", { cost: formatPeso(newCost), price: formatPeso(price), loss: formatPeso(newCost - price) }),
        loss: true,
      };
    }
    if (hasPrice && Math.abs(newCost - price) < 0.005) {
      return { text: t("product.costUpEven", { cost: formatPeso(newCost) }), loss: true };
    }
    // Went up (from a known puhunan): say by how much, and the tubo left
    if (oldCost !== null && newCost > oldCost) {
      if (!hasPrice) {
        return { text: t("product.costUpNoPrice", { from: formatPeso(oldCost), to: formatPeso(newCost) }), loss: false };
      }
      return {
        text: t("product.costUpText", { from: formatPeso(oldCost), to: formatPeso(newCost), tubo: formatPeso(price - newCost) }),
        loss: false,
      };
    }
    return null; // went down, or the first puhunan: nothing to fix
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

  // Price changes sheet: where the change came from, in words
  function sourceWord(source: PriceChangeSource): string {
    if (source === "edit") {
      return t("product.changeFromEdit");
    }
    if (source === "restock") {
      return t("product.changeFromRestock");
    }
    return t("product.changeFromPriceLater");
  }

  // A puhunan for the Price changes sheet: null means none was saved
  function costText(cost: number | null): string {
    return cost !== null ? formatPeso(cost) : t("product.costNone");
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
  // Sold for less than it cost (a price of 0 = "Price later", not a loss)
  const losesMoney = product.cost !== null && product.price > 0 && product.price < product.cost;
  const total = product.price * quantity;

  // The big green button. A "Price later" product has no price yet, so no "₱0.00"
  let sellTitle = t("home.sellQty", { count: quantity, price: formatPeso(total) });
  if (isSoldOut) {
    sellTitle = t("product.outOfStock");
  } else if (hasNoPrice(product)) {
    sellTitle = t("home.sellQtyNoPrice", { count: quantity });
  }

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

  // The pill under the price: "24 in stock"
  let stockText = t("product.inStock", { count: product.stock });
  if (!product.trackStock) {
    stockText = t("product.loose");
  } else if (isSoldOut) {
    stockText = t("product.outOfStock");
  } else if (isLow) {
    stockText = t("product.leftLow", { count: product.stock });
  }
  // Expiry: expired or within 7 days = a line at the top. Later than that =
  // a row in Details.
  let expiryText: string | null = null;
  let expiryColor = colors.red;
  if (nextExpiry !== null) {
    const words = { date: promiseDateLabel(nextExpiry.date), count: nextExpiry.left };
    const status = expiryStatus(nextExpiry.date);
    if (status === "expired") {
      expiryText = t("expiry.expired", words);
    } else if (status === "soon") {
      expiryText = t("expiry.soon", words);
      expiryColor = colors.orange;
    }
  }

  // Bought by the pack: "3 packs + 4 pcs" under Restock
  const packText = packBreakdown(product.stock, product.packName, product.packSize);
  // The pack, only when all three parts are set (null = no pack)
  let pack: { name: string; size: number; price: number } | null = null;
  if (product.packName !== null && product.packSize !== null && product.packPrice !== null) {
    pack = { name: product.packName, size: product.packSize, price: product.packPrice };
  }
  // "Snap knows it ✓" / "Snap: 1 of 3 right picks" (on the Snap photos
  // row). In words: dots are only for Train Snap, where they count sides
  let snapText: string | null = null;
  if (snapStatus !== null) {
    snapText =
      snapStatus.picks >= EARN_PICKS
        ? t("snap.knowsShort")
        : t("snap.learningShort", { count: snapStatus.picks, needed: EARN_PICKS });
  }

  // Details: what you look up once in a while, one row each, in words big
  // enough to read (design A, 2026-12-20: these were small lines at the top)
  const openEdit = () => askPin(() => router.push({ pathname: "/edit/[id]", params: { id: product.id } }));
  const details: DetailRowProps[] = [];
  if (product.category !== null) {
    details.push({ label: t("form.category"), value: product.category });
  }
  // Puhunan, tubo and price changes: not in Simple mode
  if (!simpleMode) {
    if (product.cost === null) {
      details.push({ label: t("product.puhunan"), value: t("product.addIt"), onPress: openEdit });
    } else {
      details.push({ label: t("product.puhunan"), value: formatPeso(product.cost) });
      if (losesMoney) {
        details.push({ label: t("product.loseEach"), value: formatPeso(product.cost - product.price), red: true });
      } else if (product.price > 0) {
        details.push({ label: t("product.statTubo"), value: formatPeso(product.price - product.cost) });
      }
    }
    if (priceChanges.length > 0) {
      details.push({ label: t("product.priceChangesTitle"), value: t("product.see"), onPress: () => setChangesOpen(true) });
    }
  }
  if (nextExpiry !== null && expiryStatus(nextExpiry.date) === "later") {
    details.push({
      label: t("product.nextExpiry"),
      value: t("product.nextExpiryValue", { date: promiseDateLabel(nextExpiry.date), count: nextExpiry.left }),
    });
  }
  if (product.barcode !== null) {
    details.push({ label: t("form.barcode"), value: product.barcode });
  }
  if (snapStatus !== null) {
    details.push({
      label: t("product.snapLabel"),
      value:
        snapStatus.picks >= EARN_PICKS
          ? t("product.snapKnows")
          : t("product.snapLearning", { count: snapStatus.picks, needed: EARN_PICKS }),
    });
  }

  // What you can do with it, in two groups (Mikkei's pick A, 2026-12-13):
  // "Stock" = the daily actions first, "Scan & label" = one-time setup, quieter.
  // Lists (not JSX with lots of ? :) so each card knows its first row
  // (no line above it). Which rows show depends on the product.
  const stockActions: ActionRowProps[] = [];
  if (pack !== null) {
    // A whole pack at its pack price (cigarettes, a tray of eggs)
    stockActions.push({
      cartoon: "sell",
      tint: colors.greenBg,
      title: t("product.sellPackTile", { pack: packWord(pack.name, 1) }),
      subtitle: t("product.sellPackSub", { price: formatPeso(pack.price), count: pack.size }),
      disabled: product.trackStock && product.stock < pack.size,
      onPress: handleSellPack,
    });
  }
  if (product.trackStock) {
    stockActions.push({
      cartoon: "restock",
      tint: colors.greenBg,
      title: t("product.restock"),
      subtitle: packText !== null ? packText : t("product.alertAt", { count: product.lowStockLevel }),
      onPress: () => setRestockPreset([suggestRestock(product)]),
    });
    stockActions.push({
      cartoon: "checklist",
      tint: colors.blueBg,
      title: t("product.countShelf"),
      subtitle: t("product.lastCount", { text: lastCountText }),
      onPress: () => setCounting(true),
    });
    // The family takes some: stock goes down, but it's not a sale
    stockActions.push({
      cartoon: "home",
      tint: colors.yellowBg,
      title: t("kuha.title"),
      subtitle: t("kuha.sub"),
      disabled: product.stock <= 0,
      onPress: openTake,
    });
    // Only when a batch is expired or expires within 7 days
    if (nextExpiry !== null && expiryStatus(nextExpiry.date) !== "later") {
      stockActions.push({
        cartoon: "expired",
        tint: colors.redBg,
        title: t("expiry.pullTile"),
        subtitle: t("expiry.pullTileSub", { count: nextExpiry.left, date: promiseDateLabel(nextExpiry.date) }),
        onPress: openPullOut,
      });
    }
  }
  // No factory barcode: reference photos for Snap, and a label
  const setupActions: ActionRowProps[] = [];
  if (needsSnap) {
    setupActions.push({
      cartoon: "camera",
      tint: colors.purpleBg,
      title: t("product.snapTile"),
      subtitle: snapText !== null ? snapText : t("product.snapRowSub"),
      onPress: () => setSnapOpen(true),
    });
    setupActions.push({
      cartoon: "qr",
      tint: colors.yellowBg,
      title: t("product.labelTile"),
      // What the sticker does: a loose item's scan always sells 1 at
      // its price (so it fits fixed-price ones like ₱10 ice)
      subtitle: !product.trackStock
        ? t("product.labelSubLoose", { price: formatPeso(product.price) })
        : product.barcode !== null && isStoreCode(product.barcode)
          ? t("product.labelSubAgain")
          : t("product.labelSub"),
      onPress: () => router.push({ pathname: "/labels", params: { id: product.id } }),
    });
  }

  // The same item in another flavor: Add Product, already filled in
  const similarActions: ActionRowProps[] = [
    {
      cartoon: "add-product",
      tint: colors.greenBg,
      title: t("product.copyTile"),
      subtitle: t("product.copySub"),
      onPress: () => router.push({ pathname: "/add", params: { copyId: product.id } }),
    },
  ];

  return (
    // ScrollView: the screen is long, and the boxes need room for the keyboard
    <KeyboardSafe>
      {/* Nothing peeked (opened from Insights, the bell, a widget): the screen
          fades in once instead of popping in after an empty slide */}
      <Animated.View entering={peeked === null ? FadeIn.duration(200) : undefined} style={styles.flex1}>
      <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
        {/* Puts the product's name in the header at the top */}
        {/* The ☆ at the top right: tap to put the product in "Quick sell" on Home */}
        <Stack.Screen
          options={{
            title: "", // the name is right below, beside the photo
            // Edit (needs the owner PIN if one is set) and the star (Quick sell)
            headerRight: () => (
              <View style={styles.headerButtons}>
                <Pressable
                  onPress={openEdit}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel={t("product.edit")}
                >
                  <Icon name="edit" size={24} color={colors.textSoft} />
                </Pressable>
                <Pressable
                  onPress={toggleFavorite}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel={product.favorite ? t("product.unfavorite") : t("product.favorite")}
                >
                  <Icon name={product.favorite ? "star" : "star-outline"} size={26} color={product.favorite ? colors.yellow : colors.textMuted} />
                </Pressable>
              </View>
            ),
          }}
        />

        {/* ── Top: the photo, and beside it the name, the price and the stock.
            Nothing else: the rest is in Details (design A, 2026-12-20). ── */}
        <View style={styles.top}>
          {product.photo !== null ? (
            <Image source={{ uri: photoUri(product.photo) }} style={styles.photo} fadeDuration={0} />
          ) : (
            <View style={[styles.photo, styles.photoEmpty]}>
              <SarryIcon name={categoryIcon(product.category)} size={60} />
            </View>
          )}
          <View style={styles.topWords}>
            <Text style={styles.name} accessibilityRole="header">{product.name}</Text>
            {product.price > 0 ? (
              <Money value={product.price} size={34} color={colors.text} smallCents fit />
            ) : (
              // No price yet ("Price later"): tap to set it
              <Pressable onPress={handleSetPrice} hitSlop={8} accessibilityRole="button">
                <Text style={styles.setPrice}>{t("priceAsk.setPrice")}</Text>
              </Pressable>
            )}
            {/* Red tint = low or none left. The words say it too. */}
            <View style={[styles.stockPill, isLow || isSoldOut ? styles.stockPillLow : null]}>
              <Text style={styles.stockText}>{stockText}</Text>
            </View>
          </View>
        </View>
        {/* Only when a batch is expired or expires within 7 days */}
        {expiryText !== null ? <Text style={[styles.expiryLine, { color: expiryColor }]}>{expiryText}</Text> : null}

        {/* ── Sell ── */}
        <Card>
          <View style={styles.quantityRow}>
            {/* Hold − / + to keep counting (RepeatPressable) */}
            <RepeatPressable
              style={styles.quantityButton}
              onStep={decreaseQuantity}
              hitSlop={6}
              accessibilityLabel={t("home.less")}
            >
              <Icon name="remove" size={font(26)} color={colors.textSoft} />
            </RepeatPressable>
            <Text style={styles.quantity}>{quantity}</Text>
            <RepeatPressable
              style={[styles.quantityButton, styles.quantityPlus]}
              onStep={increaseQuantity}
              hitSlop={6}
              accessibilityLabel={t("home.more")}
            >
              <Icon name="add" size={font(26)} color={colors.green} />
            </RepeatPressable>
          </View>
          <Button
            title={sellTitle}
            cartoon="sell"
            color="green"
            size="big"
            disabled={isSoldOut}
            onPress={handleSell}
          />

          {/* Loose items are often sold by peso amount (ice ₱10): kept here */}
          {!product.trackStock ? (
            <View style={styles.amountRow}>
              <Input
                label={t("product.sellByAmount")}
                prefix="₱"
                placeholder="10"
                keyboardType="decimal-pad"
                value={amountText}
                onChangeText={(text) => {
                  setAmountText(text);
                  setAmountBad(null);
                }}
                shake={amountBad !== null ? amountBad.count : 0}
                error={amountBad !== null ? amountBad.message : null}
                containerStyle={styles.flex1}
              />
              <Button title={t("product.sellShort")} color="green" style={styles.amountButton} onPress={handleSellAmount} />
            </View>
          ) : null}
        </Card>

        {/* ── What you can do with it: two calm cards of rows ── */}
        <ActionGroup title={t("product.groupStock")} actions={stockActions} />
        <DetailsCard rows={details} />
        <ActionGroup title={t("product.groupSetup")} actions={setupActions} quiet />
        <ActionGroup title={t("product.groupSimilar")} actions={similarActions} quiet />

        {/* Remove: a quiet red link at the bottom, away from everything else
            (needs the owner PIN if one is set; removed products can come back) */}
        <Pressable
          style={styles.removeLink}
          onPress={() => askPin(handleRemove)}
          hitSlop={8}
          accessibilityRole="button"
        >
          <Text style={styles.removeText}>{t("product.removeThis")}</Text>
        </Pressable>
        {!product.trackStock ? <Text style={styles.small}>{t("product.looseNote")}</Text> : null}

        {/* Count the shelf: one box in a sheet */}
        <Sheet visible={counting} title={t("product.countShelf")} onClose={() => setCounting(false)}>
          <Input
            label={t("product.countLabel")}
            placeholder="0"
            keyboardType="number-pad"
            autoFocus
            value={countText}
            onChangeText={(text) => {
              setCountText(text);
              setCountBad(null);
            }}
            shake={countBad !== null ? countBad.count : 0}
            error={countBad !== null ? countBad.message : null}
          />
          <Button title={t("product.save")} color="blue" style={styles.sheetButton} onPress={handleSaveCount} />
        </Sheet>

        {/* Pull out expired: how many came off the shelf (starts with the batch's count) */}
        <Sheet visible={pulling} title={t("expiry.pullTitle")} onClose={() => setPulling(false)}>
          <Input
            label={t("expiry.pullLabel")}
            placeholder="0"
            keyboardType="number-pad"
            autoFocus
            value={pullText}
            onChangeText={(text) => {
              setPullText(text);
              setPullBad(null);
            }}
            shake={pullBad !== null ? pullBad.count : 0}
            error={pullBad !== null ? pullBad.message : null}
          />
          <Text style={styles.pullNote}>{t("expiry.pullNote")}</Text>
          {/* The loss, worked out while typing (only when the puhunan is known) */}
          {product.cost !== null && parseCount(pullText) > 0 ? (
            <Text style={styles.pullNote}>{t("expiry.pullLoss", { amount: formatPeso(product.cost * parseCount(pullText)) })}</Text>
          ) : null}
          <Button title={t("expiry.pullSave")} color="red" style={styles.sheetButton} onPress={handleSavePullOut} />
        </Sheet>

        {/* Kuha sa tindahan: how many the family took */}
        <Sheet visible={taking} title={t("kuha.title")} onClose={() => setTaking(false)}>
          <Input
            label={t("kuha.label")}
            placeholder="1"
            keyboardType="number-pad"
            autoFocus
            selectTextOnFocus
            value={takeText}
            onChangeText={(text) => {
              setTakeText(text);
              setTakeBad(null);
            }}
            shake={takeBad !== null ? takeBad.count : 0}
            error={takeBad !== null ? takeBad.message : null}
          />
          <Text style={styles.pullNote}>{t("kuha.note")}</Text>
          {/* What it cost the store (hidden in Simple mode, like all puhunan) */}
          {!simpleMode && product.cost !== null && parseCount(takeText) > 0 ? (
            <Text style={styles.pullNote}>{t("kuha.cost", { amount: formatPeso(product.cost * parseCount(takeText)) })}</Text>
          ) : null}
          <Button title={t("kuha.save")} color="green" style={styles.sheetButton} onPress={handleSaveTake} />
        </Sheet>

        {/* Photos for Snap: the same card as before, in a sheet */}
        <Sheet visible={snapOpen} title={t("product.snapRow")} onClose={() => setSnapOpen(false)}>
          <SnapPhotosCard productId={product.id} />
          {/* Straight to the game with this one item */}
          {snapNeedsDevBuild() ? null : (
            <Button
              title={t("trainSnap.trainThis")}
              color="green"
              style={styles.sheetButton}
              onPress={() => {
                setSnapOpen(false);
                router.push({ pathname: "/train-snap", params: { item: product.id } });
              }}
            />
          )}
        </Sheet>

        {/* Price changes: one row per change, newest first */}
        <Sheet visible={changesOpen} title={t("product.priceChangesTitle")} onClose={() => setChangesOpen(false)}>
          {priceChanges.map((change) => (
            <View key={change.id} style={styles.changeRow}>
              <Text style={styles.changeDate}>
                {dayTitle(change.changedAt)} · {sourceWord(change.source)}
              </Text>
              {/* Only the parts that really changed get a line */}
              {Math.abs(change.oldPrice - change.newPrice) >= 0.005 ? (
                <Text style={styles.changeText}>
                  {t("product.priceChangeLine", { from: formatPeso(change.oldPrice), to: formatPeso(change.newPrice) })}
                </Text>
              ) : null}
              {change.oldCost !== change.newCost ? (
                <Text style={styles.changeText}>
                  {t("product.costChangeLine", { from: costText(change.oldCost), to: costText(change.newCost) })}
                </Text>
              ) : null}
            </View>
          ))}
        </Sheet>

        {/* After a restock that raised the puhunan: change the price now? */}
        <Sheet visible={costNudge !== null} title={t("product.costUpTitle")} onClose={() => setCostNudge(null)}>
          {costNudge !== null ? (
            <View style={styles.nudgeBody}>
              <SarrySays
                pose={costNudge.loss ? "worried" : "thinking"}
                kind={costNudge.loss ? "worried" : "talk"}
                size={52}
                text={costNudge.text}
              />
              <Button
                title={t("product.changePrice")}
                color={costNudge.loss ? "red" : "green"}
                onPress={() => {
                  setCostNudge(null);
                  // The Edit screen has the price box (PIN first, like the pencil)
                  askPin(() => router.push({ pathname: "/edit/[id]", params: { id: product.id } }));
                }}
              />
              <Button title={t("product.keepPrice")} color="grey" outline onPress={() => setCostNudge(null)} />
            </View>
          ) : null}
        </Sheet>

        <ProductPicker
          visible={restockPreset !== null}
          mode="restock"
          askExpiry
          askCost
          oneProduct
          preselect={restockPreset ?? undefined}
          title={t("product.restockOneTitle", { name: product.name })}
          confirmLabel={t("home.restockPickerConfirm")}
          onCancel={() => setRestockPreset(null)}
          onConfirm={handleRestockPicked}
        />
        {pinModal}
      </ScrollView>
      </Animated.View>
    </KeyboardSafe>
  );
}

// One action on the product screen: Sarry's cartoon icon on a soft tinted
// square, the action and one short line under it, a › on the right.
type ActionRowProps = {
  cartoon: CartoonIconName;
  tint: string;
  title: string;
  subtitle?: string;
  disabled?: boolean;
  onPress: () => void;
};

// A small label and a card with the rows, a thin line between them.
// quiet = the setup group: smaller icons, so the daily actions lead.
// Nothing to show (e.g. a product with a factory barcode has no setup) = nothing drawn.
function ActionGroup(props: { title: string; actions: ActionRowProps[]; quiet?: boolean }) {
  const styles = useStyles(makeStyles);
  if (props.actions.length === 0) {
    return null;
  }
  return (
    <View>
      <Text style={styles.groupLabel}>{props.title}</Text>
      <View style={styles.groupCard}>
        {props.actions.map((action, index) => (
          <ActionRow key={action.title} {...action} first={index === 0} quiet={props.quiet === true} />
        ))}
      </View>
    </View>
  );
}

// {...action} = "spread": passes every field of `action` as its own prop
// (cartoon={action.cartoon} title={action.title} ...), so we don't list them all.
function ActionRow(props: ActionRowProps & { first: boolean; quiet: boolean }) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const iconBox = props.quiet ? 30 : 38;
  return (
    <PressableScale
      style={[styles.actionRow, props.first ? null : styles.actionRowLine, props.disabled ? styles.actionDisabled : null]}
      onPress={props.onPress}
      disabled={props.disabled}
      accessibilityRole="button"
      accessibilityLabel={props.subtitle !== undefined ? props.title + ", " + props.subtitle : props.title}
    >
      <View style={[styles.actionIcon, { width: iconBox, height: iconBox, backgroundColor: props.tint }]}>
        <SarryIcon name={props.cartoon} size={font(props.quiet ? 20 : 24)} />
      </View>
      <View style={styles.flex1}>
        <Text style={props.quiet ? styles.actionTitleQuiet : styles.actionTitle}>{props.title}</Text>
        {props.subtitle !== undefined ? <Text style={styles.actionSub}>{props.subtitle}</Text> : null}
      </View>
      <Icon name="chevron-right" size={font(20)} color={colors.textMuted} />
    </PressableScale>
  );
}

// One line of Details: what it is on the left, its value on the right.
// With onPress the value is a green link ("Add it ›").
type DetailRowProps = {
  label: string;
  value: string;
  red?: boolean;
  onPress?: () => void;
};

function DetailsCard(props: { rows: DetailRowProps[] }) {
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  if (props.rows.length === 0) {
    return null;
  }
  return (
    <View>
      <Text style={styles.groupLabel}>{t("product.groupDetails")}</Text>
      <View style={styles.groupCard}>
        {props.rows.map((row, index) => (
          <Pressable
            key={row.label}
            style={[styles.detailRow, index === 0 ? null : styles.actionRowLine]}
            onPress={row.onPress}
            disabled={row.onPress === undefined}
            accessibilityRole={row.onPress !== undefined ? "button" : "text"}
            accessibilityLabel={row.label + ", " + row.value}
          >
            <Text style={styles.detailLabel}>{row.label}</Text>
            <Text
              style={[
                styles.detailValue,
                row.onPress !== undefined ? styles.detailLink : null,
                row.red ? styles.detailRed : null,
              ]}
            >
              {row.value}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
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
    // The top: no card around it. The photo left, the words beside it.
    top: {
      flexDirection: "row",
      alignItems: "center",
      gap: 16,
      paddingBottom: 4,
    },
    topWords: {
      flex: 1, // the rest of the width, so a long name wraps
      alignItems: "flex-start",
      gap: 4,
    },
    stockPill: {
      marginTop: 2,
      paddingHorizontal: 14,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: colors.greenBg,
    },
    stockPillLow: {
      backgroundColor: colors.redBg,
    },
    // Normal text color on the tint: green or red words would be too faint
    stockText: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.text,
    },
    pullNote: {
      marginTop: 8,
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
    expiryLine: {
      fontSize: font(15),
      fontFamily: fonts.label,
    },
    nudgeBody: {
      gap: 10,
      paddingBottom: 4,
    },
    changeRow: {
      paddingVertical: 10,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    changeDate: {
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
    changeText: {
      marginTop: 2,
      fontSize: font(16),
      fontFamily: fonts.label,
      color: colors.text,
    },
    detailRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 16,
      minHeight: 48,
      paddingVertical: 8,
    },
    detailLabel: {
      fontSize: font(15),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    detailValue: {
      flexShrink: 1, // a long value wraps instead of pushing the label out
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.text,
      textAlign: "right",
    },
    detailLink: {
      color: colors.green,
    },
    detailRed: {
      color: colors.red,
    },
    headerButtons: {
      flexDirection: "row",
      alignItems: "center",
      gap: 18,
    },
    // "STOCK" / "SCAN & LABEL" over each card (like More's group titles)
    groupLabel: {
      fontSize: font(12),
      fontFamily: fonts.label,
      letterSpacing: 1,
      textTransform: "uppercase",
      color: colors.textSoft,
      marginBottom: 8,
      marginLeft: 2,
    },
    groupCard: {
      paddingHorizontal: 14,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    actionRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      minHeight: 60, // grows with Large / Extra large text
      paddingVertical: 10,
    },
    actionRowLine: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.divider,
    },
    actionDisabled: {
      opacity: 0.5,
    },
    actionIcon: {
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
    },
    actionTitle: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.text,
    },
    actionTitleQuiet: {
      fontSize: font(14),
      fontFamily: fonts.bodyMedium,
      color: colors.text,
    },
    actionSub: {
      marginTop: 1,
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
    removeLink: {
      alignSelf: "center",
      minHeight: 44,
      justifyContent: "center",
      paddingHorizontal: 12,
      marginTop: 4,
    },
    removeText: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.red,
    },
    sheetButton: {
      marginTop: 12,
    },
    photo: {
      width: 120,
      height: 120,
      borderRadius: radius.large,
    },
    photoEmpty: {
      backgroundColor: colors.greenBg,
      alignItems: "center",
      justifyContent: "center",
    },
    setPrice: {
      fontSize: font(24),
      fontFamily: fonts.title,
      color: colors.green,
      marginVertical: 6,
    },
    name: {
      fontSize: font(19),
      fontFamily: fonts.title,
      color: colors.text,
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
    amountRow: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: 8,
      marginTop: 14,
    },
    amountButton: {
      marginBottom: 2,
    },
    small: {
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginTop: 4,
    },
  });
}

import { router, Stack, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Image, Pressable, Share, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import { listFade } from "@/motion";

import Button from "@/components/Button";
import EmptyState from "@/components/EmptyState";
import Gradient from "@/components/Gradient";
import Icon from "@/components/Icon";
import SarryIcon from "@/components/SarryIcon";
import { StrikeText, TickCircle } from "@/components/Tick";
import Input from "@/components/Input";
import ProductPicker, { PickedItem } from "@/components/ProductPicker";
import Sheet from "@/components/Sheet";
import SwipeRow from "@/components/SwipeRow";
import Toast from "@/components/Toast";
import ScreenTip from "@/components/ScreenTip";
import {
  addLowStockToList,
  addShoppingItem,
  deleteWithUndo,
  getAllProducts,
  getSetting,
  getShoppingList,
  setSetting,
  restockBoughtShopping,
  getShoppingCostChanges,
  ShoppingCostChange,
  saveShoppingTrip,
  setShoppingByPack,
  setShoppingChecked,
  setShoppingPrice,
  setShoppingQuantity,
  putBack,
  ShoppingItem,
} from "@/db";
import { categoryIcon } from "@/categoryIcon";
import { localDateText } from "@/dates";
import { packWord } from "@/packs";
import { photoUri } from "@/photos";
import { cardShadow, fonts, formatPeso, parseCount, parsePeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { sarryAlert, sarryError } from "@/dialog";
import { showUndo } from "@/undo";
import { waitForSaves } from "@/pendingSave";

// This file is the route "/shopping-list" (Home → Shopping tile):
// what to buy from the supplier. One tap adds everything that's running low
// (with how many to buy), or add things yourself. Tick items while buying;
// a restock (the delivery) ticks the product by itself, and "Add bought
// items to stock" restocks everything ticked at once.
// A Promise that "resolves" (finishes) after `ms` milliseconds.
// `await wait(450)` = pause this function here for 0.45 s; the rest of the
// app keeps running meanwhile (taps, animations), only this function waits.
function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// A row counted in its product's pack ("2 cases"): the pack's size (24).
// null = counted in pieces (no pack, or the row is set to pieces).
// The quantity is ALWAYS saved in pieces; this only changes how it's shown
// and how much − / + move it.
function packSizeOf(item: ShoppingItem): number | null {
  if (item.byPack && item.packSize !== null && item.packSize >= 2) {
    return item.packSize;
  }
  return null;
}

// "2 cases" for a row counted in packs, "48" for one in pieces
function quantityWords(item: ShoppingItem): string {
  const size = packSizeOf(item);
  if (size === null || item.packName === null) {
    return String(item.quantity);
  }
  const packs = Math.round(item.quantity / size);
  return `${packs} ${packWord(item.packName, packs)}`;
}

export default function ShoppingListScreen() {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets(); // room for the phone's bottom buttons

  const [items, setItems] = useState<ShoppingItem[]>([]);
  // false until the first read is done: the "empty" message must never show
  // for a moment before the real list (that looked like a redraw)
  const [loaded, setLoaded] = useState(false);
  // How many products are running low and NOT on the list yet
  const [lowNotListed, setLowNotListed] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  // "Add item": the sheet, the product picker, and the typed-in item
  const [addOpen, setAddOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newQuantity, setNewQuantity] = useState("1");
  const [newPrice, setNewPrice] = useState("");
  // A missing name / wrong price: the box shakes and says why (no popup)
  const [nameBad, setNameBad] = useState<{ message: string; count: number } | null>(null);
  const [priceBad, setPriceBad] = useState<{ message: string; count: number } | null>(null);
  // The price sheet: which item it's for (null = closed) and the typed price
  const [priceItem, setPriceItem] = useState<ShoppingItem | null>(null);
  const [priceText, setPriceText] = useState("");
  // A wrong price in the price sheet: the box shakes and says why
  const [sheetPriceBad, setSheetPriceBad] = useState<{ message: string; count: number } | null>(null);
  // "Set prices" round: chainOn = the sheet walks through every item without a
  // price; chainSkipped = ones skipped this round; step / total = "2 of 5"
  const [chainOn, setChainOn] = useState(false);
  const [chainSkipped, setChainSkipped] = useState<number[]>([]);
  const [chainStep, setChainStep] = useState(1);
  const [chainTotal, setChainTotal] = useState(0);

  // The trip's budget (null = none set), kept in the settings table
  const [budget, setBudget] = useState<number | null>(null);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [budgetText, setBudgetText] = useState("");
  const [budgetBad, setBudgetBad] = useState<{ message: string; count: number } | null>(null);
  // True while something is being saved. A ref changes at once (no redraw),
  // so a fast second tap already sees it.
  const savingRef = useRef(false);

  // Run a save, and ignore more taps until it is done. Without this, a double
  // tap added an item twice, or put the bought items in stock twice.
  // `save` is an async function; `finally` runs even if it failed, so the
  // buttons can never stay blocked.
  async function saveOnce(save: () => Promise<void>) {
    if (savingRef.current) {
      return;
    }
    savingRef.current = true;
    try {
      await save();
    } finally {
      savingRef.current = false;
    }
  }

  async function load() {
    try {
      await waitForSaves(); // "Add as product" may still be saving
      const list = await getShoppingList(db);
      setItems(list);
      const savedBudget = await getSetting(db, "shopping_budget");
      const budgetNumber = savedBudget !== null ? parsePeso(savedBudget) : NaN;
      setBudget(isNaN(budgetNumber) || budgetNumber <= 0 ? null : budgetNumber);
      // Low products that aren't on the list (not bought) yet
      const products = await getAllProducts(db);
      const listed = list.filter((item) => !item.checked && item.productId !== null).map((item) => item.productId);
      const low = products.filter(
        (p) => p.trackStock && p.stock <= p.lowStockLevel && !listed.includes(p.id)
      );
      setLowNotListed(low.length);
    } catch (error) {
      console.log("Couldn't load the shopping list:", error);
    }
    setLoaded(true); // after a failure too: show the screen anyway
  }

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  async function handleAddLow() {
    try {
      const added = await addLowStockToList(db);
      await load();
      setToast(added > 0 ? t("shopping.addedLow", { count: added }) : t("shopping.addLowNone"));
    } catch (error) {
      sarryError(error);
    }
  }

  // Optimistic: the tick and the number change at once, then the database and
  // a fresh load catch up. If saving fails, the load puts back what's saved.
  function changeRow(id: number, change: Partial<ShoppingItem>) {
    setItems((current) => current.map((row) => (row.id === id ? { ...row, ...change } : row)));
  }

  async function toggle(item: ShoppingItem) {
    changeRow(item.id, { checked: !item.checked });
    try {
      await setShoppingChecked(db, item.id, !item.checked);
    } catch (error) {
      sarryError(error);
    }
    // Just ticked: let the tick and the line draw before the row drops to
    // the bottom of the list (the reload puts bought things last)
    if (!item.checked) {
      await wait(450);
    }
    await load();
  }

  // by = +1 or −1: one piece, or one whole pack when the row counts in packs
  async function changeQuantity(item: ShoppingItem, by: number) {
    const step = packSizeOf(item) ?? 1;
    const next = Math.max(step, item.quantity + by * step);
    changeRow(item.id, { quantity: next });
    try {
      await setShoppingQuantity(db, item.id, next);
    } catch (error) {
      sarryError(error);
    }
    await load();
  }

  // pcs ⇄ case. Switching to cases rounds UP to whole cases (30 pcs → 2 cases).
  async function switchCounting(item: ShoppingItem, byPack: boolean) {
    if (item.packSize === null || byPack === item.byPack) {
      return;
    }
    const quantity = byPack ? Math.max(1, Math.ceil(item.quantity / item.packSize)) * item.packSize : item.quantity;
    changeRow(item.id, { byPack: byPack, quantity: quantity });
    try {
      await setShoppingByPack(db, item.id, byPack, quantity);
    } catch (error) {
      sarryError(error);
    }
    await load();
  }

  // Deleted at once (no "sure?"); the toast's UNDO puts it back
  async function deleteItem(item: ShoppingItem) {
    try {
      const saved = await deleteWithUndo(db, "shopping_list", item.id);
      await load();
      if (saved !== null) {
        showUndo(t("undo.deleted", { name: item.name }), async () => {
          await putBack(db, saved);
          await load();
        });
      }
    } catch (error) {
      sarryError(error);
    }
  }

  // Products chosen in the picker → on the list with their quantities
  async function handlePicked(picked: PickedItem[]) {
    setPickerOpen(false);
    setAddOpen(false);
    try {
      for (const item of picked) {
        await addShoppingItem(db, item.product.name, item.quantity, item.product.id);
      }
      await load();
    } catch (error) {
      sarryError(error);
    }
  }

  // Something typed by hand (a new thing the store doesn't sell yet)
  async function handleAddTyped() {
    const name = newName.trim();
    const quantity = parseCount(newQuantity);
    if (name === "") {
      setNameBad((before) => ({ message: t("shopping.missing"), count: before === null ? 1 : before.count + 1 }));
      return;
    }
    // The price is optional: empty = no price yet
    let price: number | null = null;
    if (newPrice.trim() !== "") {
      price = parsePeso(newPrice);
      if (isNaN(price) || price < 0) {
        setPriceBad((before) => ({ message: t("shopping.badPrice"), count: before === null ? 1 : before.count + 1 }));
        return;
      }
    }
    try {
      await addShoppingItem(db, name, isNaN(quantity) || quantity < 1 ? 1 : quantity, null, price);
      setNewName("");
      setNewQuantity("1");
      setNewPrice("");
      setAddOpen(false);
      await load();
    } catch (error) {
      sarryError(error);
    }
  }

  // ─── The price sheet ────────────────────────────────────────────────

  function openPrice(item: ShoppingItem) {
    setPriceItem(item);
    // Start with the price we count with now (typed, or the puhunan); for a
    // row counted in packs, the price of ONE pack
    const size = packSizeOf(item) ?? 1;
    setPriceText(item.priceEach !== null ? String(Math.round(item.priceEach * size * 100) / 100) : "");
  }

  // The next item still to buy that has no price, leaving out the one we are
  // on and the ones skipped on this round
  function findNextUnpriced(currentId: number, skipped: number[]): ShoppingItem | undefined {
    return items.find(
      (item) => !item.checked && item.priceEach === null && item.id !== currentId && !skipped.includes(item.id)
    );
  }

  // The "N items have no price yet" line: start a round. The price sheet opens
  // on the first one, and "Save and next" walks through the rest.
  function openFirstUnpriced() {
    const first = items.find((item) => !item.checked && item.priceEach === null);
    if (first !== undefined) {
      setChainOn(true);
      setChainSkipped([]);
      setChainStep(1);
      setChainTotal(items.filter((item) => !item.checked && item.priceEach === null).length);
      openPrice(first);
    }
  }

  // Close the price sheet and end the round
  function closePriceSheet() {
    setPriceItem(null);
    setChainOn(false);
  }

  // After a save or a skip: go to the next unpriced item, or finish the round
  function goToNext(currentId: number, skipped: number[]) {
    const next = chainOn ? findNextUnpriced(currentId, skipped) : undefined;
    if (next !== undefined) {
      setChainStep((step) => step + 1);
      openPrice(next);
      setSheetPriceBad(null);
    } else {
      if (chainOn && skipped.length === 0) {
        setToast(t("shopping.allPriced"));
      }
      closePriceSheet();
    }
  }

  async function savePrice(price: number | null) {
    if (priceItem === null) {
      return;
    }
    try {
      await setShoppingPrice(db, priceItem.id, price);
      await load();
      goToNext(priceItem.id, chainSkipped);
    } catch (error) {
      sarryError(error);
    }
  }

  // Skip: leave this one without a price and move on
  function handleSkipPrice() {
    if (priceItem === null) {
      return;
    }
    const skipped = [...chainSkipped, priceItem.id];
    setChainSkipped(skipped);
    goToNext(priceItem.id, skipped);
  }

  function handleSavePrice() {
    const price = parsePeso(priceText);
    if (isNaN(price) || price < 0) {
      setSheetPriceBad((before) => ({ message: t("shopping.badPrice"), count: before === null ? 1 : before.count + 1 }));
      return;
    }
    // A pack's price ÷ its pieces = one piece (saved per piece, so restock
    // and the trip history stay the same). 4 decimals so ₱500 ÷ 24 stays ₱500.
    const size = priceItem !== null ? packSizeOf(priceItem) ?? 1 : 1;
    saveOnce(() => savePrice(Math.round((price / size) * 10000) / 10000));
  }

  // ─── The budget sheet ───────────────────────────────────────────────

  function openBudget() {
    setBudgetText(budget !== null ? String(budget) : "");
    setBudgetBad(null);
    setBudgetOpen(true);
  }

  // amount = a number to keep, or null to take the budget away
  async function saveBudget(amount: number | null) {
    try {
      await setSetting(db, "shopping_budget", amount !== null ? String(amount) : null);
      setBudget(amount);
      setBudgetOpen(false);
    } catch (error) {
      sarryError(error);
    }
  }

  function handleSaveBudget() {
    const amount = parsePeso(budgetText);
    if (isNaN(amount) || amount <= 0) {
      setBudgetBad((before) => ({ message: t("shopping.badBudget"), count: before === null ? 1 : before.count + 1 }));
      return;
    }
    saveBudget(amount);
  }

  // A bought thing that isn't a product yet → the Add product form, filled
  // in with its name, price (puhunan) and how many (the stock). There you
  // scan its barcode, or switch Track stock off for a loose item.
  function makeProduct(item: ShoppingItem) {
    router.push({
      pathname: "/add",
      params: {
        shoppingId: String(item.id),
        name: item.name,
        cost: item.price !== null ? String(item.price) : "",
        stock: String(item.quantity),
      },
    });
  }

  // "Stock what I bought": first check whether a typed price would change a
  // puhunan. If so, ask; nothing is saved until the owner taps a button.
  async function handleStockBought() {
    try {
      const changes = await getShoppingCostChanges(db);
      if (changes.length === 0) {
        await stockBought(false); // no puhunan changes: stock it at once
        return;
      }
      sarryAlert(
        t("shopping.costChangedTitle", { count: changes.length }),
        t("shopping.costChangedMessage", { lines: costChangeLines(changes) }),
        [
          // Each button's onPress runs later, when it is tapped
          { text: t("shopping.costKeep"), style: "cancel", onPress: () => saveOnce(() => stockBought(false)) },
          { text: t("shopping.costUpdate"), onPress: () => saveOnce(() => stockBought(true)) },
        ],
        { cancelable: false }
      );
    } catch (error) {
      sarryError(error);
    }
  }

  // One line per changed puhunan (at most 5): "Kape: ₱14.00 → ₱15.00 (tubo ₱3.00)"
  function costChangeLines(changes: ShoppingCostChange[]): string {
    const lines: string[] = [];
    for (const change of changes.slice(0, 5)) {
      const from = change.oldCost !== null ? formatPeso(change.oldCost) : t("product.costNone");
      let line = t("shopping.costChangedLine", { name: change.name, from: from, to: formatPeso(change.newCost) });
      if (change.price > 0) {
        const tubo = change.price - change.newCost;
        line =
          tubo < 0
            ? t("shopping.costChangedLoss", { line: line, loss: formatPeso(-tubo) })
            : t("shopping.costChangedTubo", { line: line, tubo: formatPeso(tubo) });
      }
      lines.push(line);
    }
    if (changes.length > 5) {
      lines.push(t("shopping.costChangedMore", { count: changes.length - 5 }));
    }
    return lines.join("\n");
  }

  // Add the bought products to stock; updateCost = use the list's prices
  // as the new puhunan (the owner tapped Update)
  async function stockBought(updateCost: boolean) {
    try {
      const count = await restockBoughtShopping(db, updateCost);
      await load();
      if (newBought.length > 0) {
        // Products are done; now the new things, one at a time
        const first = newBought[0];
        sarryAlert(
          t("shopping.newProductsTitle", { count: newBought.length }),
          t("shopping.newProductsMessage", { name: first.name }),
          [
            { text: t("shopping.later"), style: "cancel" },
            { text: t("shopping.addAsProduct"), onPress: () => makeProduct(first) },
          ]
        );
      } else {
        askWhereNext(t("shopping.stockedDone", { count: count }));
      }
    } catch (error) {
      sarryError(error);
    }
  }

  // "Done shopping": save the ticked items as a trip (Past trips), then take
  // them off the list. Warn first if some aren't in stock yet.
  // After shopping: offer the next screen (Products, Past trips) or stay here
  function askWhereNext(title: string) {
    sarryAlert(title, t("shopping.whereNext"), [
      { text: t("shopping.stay"), style: "cancel" },
      { text: t("shopping.navTrips"), onPress: () => router.push("/shopping-trips") },
      { text: t("shopping.navProducts"), onPress: () => router.push("/catalogue") },
    ]);
  }

  async function finishTrip() {
    try {
      await saveShoppingTrip(db);
      await load();
      askWhereNext(t("shopping.tripSaved"));
    } catch (error) {
      sarryError(error);
    }
  }

  function confirmDone() {
    const message =
      toStockCount > 0
        ? t("shopping.doneNotStocked", { count: toStockCount })
        : t("shopping.doneMessage", { amount: formatPeso(spent) });
    sarryAlert(t("shopping.doneTitle"), message, [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("shopping.doneShopping"),
        onPress: () => saveOnce(finishTrip),
      },
    ]);
  }

  // Send the list as text (Messenger, SMS, to whoever goes to the supplier)
  async function handleShare() {
    const lines = items.map((item) => `${item.checked ? "☑" : "☐"} ${item.name} × ${quantityWords(item)}`);
    try {
      await Share.share({
        message: `${t("shopping.shareTitle", { date: localDateText(new Date()) })}\n\n${lines.join("\n")}`,
      });
    } catch (error) {
      sarryError(error);
    }
  }

  // The numbers for the top card: what's left to buy costs `toSpend`,
  // the ticked ones cost `spent`. Items without a price can't be counted,
  // so we say how many there are instead of hiding them.
  const toBuy = items.filter((item) => !item.checked);
  let toSpend = 0;
  let spent = 0;
  let noPrice = 0;
  for (const item of items) {
    if (item.priceEach === null) {
      if (!item.checked) {
        noPrice = noPrice + 1;
      }
    } else if (item.checked) {
      spent = spent + item.priceEach * item.quantity;
    } else {
      toSpend = toSpend + item.priceEach * item.quantity;
    }
  }
  const boughtNotStocked = items.filter((item) => item.checked && !item.stocked && item.productId !== null);
  // Bought things that aren't products yet (typed by hand)
  const newBought = items.filter((item) => item.checked && !item.stocked && item.productId === null);
  const toStockCount = boughtNotStocked.length + newBought.length;
  const boughtCount = items.filter((item) => item.checked).length;

  // Budget: everything on the list that has a price (bought or not) against it
  const tripCost = toSpend + spent;
  const overBudget = budget !== null && tripCost > budget;
  let budgetWords = t("shopping.setBudget");
  if (budget !== null) {
    budgetWords = overBudget
      ? t("shopping.budgetOver", { over: formatPeso(tripCost - budget), budget: formatPeso(budget) })
      : t("shopping.budgetLeft", { left: formatPeso(budget - tripCost), budget: formatPeso(budget) });
  }

  const header = (
    <View>
      {/* Sarry's tip, the first time only. Inside the list, so it scrolls
          away with the page (above the list it stayed put and covered it) */}
      <ScreenTip id="shopping" />
      {/* The top card: how much is left to buy, about how much it costs */}
      <Gradient tone="green" style={styles.topCard}>
        <View style={styles.topRow}>
          <View style={styles.topIcon}>
            <SarryIcon name="shopping-list" size={font(28)} />
          </View>
          <View style={styles.flex1}>
            <Text style={styles.topLabel}>{t("shopping.totalToSpend")}</Text>
            <Text style={styles.topValue}>{formatPeso(toSpend)}</Text>
            <Text style={styles.topSub}>{t("shopping.itemsLeft", { count: toBuy.length })}</Text>
          </View>
        </View>
        {/* The budget: tap to set or change it. Over budget = a warm pill
            (words say it too, so it's not color alone) */}
        <Pressable
          style={[styles.budgetPill, overBudget ? styles.budgetPillOver : null]}
          onPress={openBudget}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={budgetWords}
        >
          <View style={styles.budgetDisc}>
            <SarryIcon name="cash" size={font(16)} />
          </View>
          <Text
            style={[styles.budgetText, overBudget ? styles.budgetTextOver : null]}
            numberOfLines={2}
          >
            {budgetWords}
          </Text>
          <Icon name="chevron-right" size={font(16)} color={overBudget ? colors.orange : colors.white} />
        </Pressable>
        {spent > 0 || noPrice > 0 ? (
          <View style={styles.topExtra}>
            {spent > 0 ? (
              <Text style={styles.topExtraText}>{t("shopping.spentSoFar", { amount: formatPeso(spent) })}</Text>
            ) : null}
            {noPrice > 0 ? (
              // Tap = the price sheet of the first item that has no price yet
              <Pressable
                style={styles.noPriceRow}
                onPress={openFirstUnpriced}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={t("shopping.noPriceCount", { count: noPrice })}
              >
                <View style={styles.budgetDisc}>
                  <SarryIcon name="price-check" size={font(16)} />
                </View>
                <Text style={[styles.topExtraText, styles.flex1]}>{t("shopping.noPriceCount", { count: noPrice })}</Text>
                <Icon name="chevron-right" size={font(16)} color={colors.white} />
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </Gradient>

      <View style={styles.actions}>
        <Button
          title={lowNotListed > 0 ? t("shopping.addLow", { count: lowNotListed }) : t("shopping.addLowNone")}
          cartoon="low-stock"
          color="orange"
          outline
          disabled={lowNotListed === 0}
          style={styles.flex1}
          onPress={() => saveOnce(handleAddLow)}
        />
        <Button title={t("shopping.addItem")} mIcon="add" color="green" style={styles.flex1} onPress={() => setAddOpen(true)} />
      </View>
      {/* Shortcuts: where you often go from here */}
      <View style={styles.navRow}>
        {[
          { icon: "history" as const, label: t("shopping.navTrips"), route: "/shopping-trips" as const, color: colors.blue, bg: colors.blueBg },
          { icon: "catalogue" as const, label: t("shopping.navProducts"), route: "/catalogue" as const, color: colors.green, bg: colors.greenBg },
          { icon: "low-stock" as const, label: t("shopping.navLow"), route: "/low-stock" as const, color: colors.red, bg: colors.redBg },
        ].map((link) => (
          <Pressable
            key={link.route}
            style={({ pressed }) => [styles.navButton, { backgroundColor: link.bg }, pressed ? styles.pressed : null]}
            onPress={() => router.push(link.route)}
            hitSlop={4}
            accessibilityRole="button"
          >
            <SarryIcon name={link.icon} size={font(24)} />
            <Text style={[styles.navText, { color: link.color }]} numberOfLines={1}>
              {link.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );

  const footer =
    items.length > 0 ? (
      <View style={styles.footer}>
        <View style={styles.actions}>
          <Button title={t("shopping.share")} mIcon="share" color="blue" outline style={styles.flex1} onPress={handleShare} />
          {boughtCount > 0 ? (
            <Button
              title={t("shopping.doneShopping")}
              cartoon="checklist"
              color="green"
              outline
              style={styles.flex1}
              onPress={confirmDone}
            />
          ) : null}
        </View>
      </View>
    ) : null;

  return (
    <View style={styles.screen}>
      {/* A "Past trips" button in the top bar, always in sight */}
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable
              style={styles.headerButton}
              onPress={() => router.push("/shopping-trips")}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t("shopping.navTrips")}
            >
              <SarryIcon name="history" size={font(20)} />
              <Text style={styles.headerButtonText}>{t("shopping.navTrips")}</Text>
            </Pressable>
          ),
        }}
      />
      <FlatList
        data={items}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.content}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        ListEmptyComponent={
          loaded ? (
            <EmptyState mascot="shopping" icon="cart-outline" title={t("shopping.empty")} message={t("shopping.emptyMessage")} />
          ) : null
        }
        renderItem={({ item, index }) => (
          // (No `layout` slide any more: inside a FlatList it left rows on
          // top of each other after ticking / swiping, Mikkei 2026-10-29.)
          // The gap between rows is on this wrapper, outside the swipe area.
          <Animated.View entering={listFade(index)} style={styles.rowGap}>
            {/* Swipe right = tick (or untick), left = delete */}
            <SwipeRow
              left={{
                icon: item.checked ? "undo" : "check",
                label: item.checked ? t("swipe.notYet") : t("swipe.bought"),
                tone: "green",
                onPress: () => toggle(item),
              }}
              right={{ icon: "delete", label: t("swipe.delete"), tone: "red", onPress: () => deleteItem(item) }}
            >
              <View style={[styles.row, item.checked ? styles.rowChecked : null]}>
                {/* The tick */}
                <Pressable
                  onPress={() => toggle(item)}
                  hitSlop={10}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: item.checked }}
                  accessibilityLabel={item.name}
                >
                  <TickCircle checked={item.checked} size={font(26)} />
                </Pressable>

                {item.photo !== null ? (
                  <Image source={{ uri: photoUri(item.photo) }} style={styles.thumb} />
                ) : (
                  <View style={[styles.thumb, styles.thumbEmpty]}>
                    {/* Same as every product without a photo: its category's
                        cartoon (typed-by-hand things get the bayong) */}
                    <SarryIcon name={categoryIcon(item.category)} size={font(24)} />
                  </View>
                )}

                <View style={styles.flex1}>
                <Pressable onLongPress={() => deleteItem(item)} onPress={() => toggle(item)} accessibilityRole="checkbox" accessibilityState={{ checked: item.checked }}>
                  <StrikeText text={item.name} struck={item.checked} lines={2} style={[styles.name, item.checked ? styles.nameChecked : null]} />
                  <Text style={[styles.sub, item.stocked ? styles.subStocked : null]} numberOfLines={1}>
                    {item.stocked
                      ? t("shopping.inStock")
                      : item.stock !== null
                        ? t("shopping.onShelf", { count: item.stock })
                        : t("shopping.newItem")}
                  </Text>
                </Pressable>
                {/* The price: tap to type / change it */}
                <Pressable
                  onPress={() => openPrice(item)}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={t("shopping.priceTitle")}
                >
                  {item.priceEach !== null ? (
                    <Text style={styles.priceLine} numberOfLines={2}>
                      {packSizeOf(item) !== null && item.packName !== null
                        ? t("shopping.packAndTotal", {
                            each: formatPeso(item.priceEach * (packSizeOf(item) ?? 1)),
                            pack: packWord(item.packName, 1),
                            total: formatPeso(item.priceEach * item.quantity),
                          })
                        : t("shopping.eachAndTotal", {
                            each: formatPeso(item.priceEach),
                            total: formatPeso(item.priceEach * item.quantity),
                          })}
                    </Text>
                  ) : (
                    <Text style={styles.addPrice}>{t("shopping.addPrice")}</Text>
                  )}
                </Pressable>
                {item.checked && !item.stocked && item.productId === null ? (
                  <Pressable
                    style={styles.makeProduct}
                    onPress={() => makeProduct(item)}
                    hitSlop={6}
                    accessibilityRole="button"
                  >
                    <SarryIcon name="add-product" size={font(18)} />
                    <Text style={styles.makeProductText}>{t("shopping.addAsProduct")}</Text>
                  </Pressable>
                ) : null}
                </View>

                {/* How many to buy */}
                {!item.checked ? (
                  <View style={styles.countBox}>
                    <View style={styles.stepper}>
                      <Pressable style={styles.stepButton} onPress={() => changeQuantity(item, -1)} hitSlop={6} accessibilityRole="button" accessibilityLabel={t("home.less")}>
                        <Icon name="remove" size={font(16)} color={colors.textSoft} />
                      </Pressable>
                      <Text style={styles.quantity}>{quantityWords(item)}</Text>
                      <Pressable style={[styles.stepButton, styles.stepPlus]} onPress={() => changeQuantity(item, 1)} hitSlop={6} accessibilityRole="button" accessibilityLabel={t("home.more")}>
                        <Icon name="add" size={font(16)} color={colors.green} />
                      </Pressable>
                    </View>
                    {/* A product that comes in packs: count in pieces or in its pack */}
                    {item.packName !== null && item.packSize !== null && item.packSize >= 2 ? (
                      <View style={styles.unitRow}>
                        <UnitChip label={t("shopping.pcs")} on={!item.byPack} onPress={() => switchCounting(item, false)} />
                        <UnitChip label={packWord(item.packName, 1)} on={item.byPack} onPress={() => switchCounting(item, true)} />
                      </View>
                    ) : null}
                    {packSizeOf(item) !== null ? (
                      <Text style={styles.piecesNote}>{t("shopping.piecesNote", { count: item.quantity })}</Text>
                    ) : null}
                  </View>
                ) : (
                  <Text style={styles.quantityDone}>× {quantityWords(item)}</Text>
                )}
                <Pressable onPress={() => deleteItem(item)} hitSlop={8} accessibilityRole="button" accessibilityLabel={t("common.delete")}>
                  <Icon name="close" size={font(18)} color={colors.textMuted} />
                </Pressable>
              </View>
            </SwipeRow>
          </Animated.View>
        )}
      />

      {/* Bought things not in stock yet: the big button stays in sight at the
          bottom (at the end of a long list it was easy to miss), so the
          whole supplier trip goes into stock in 1 tap */}
      {toStockCount > 0 ? (
        <View style={[styles.stockBar, { paddingBottom: 10 + insets.bottom }]}>
          <Button
            title={t("shopping.stockBought", { count: toStockCount })}
            cartoon="restock"
            color="green"
            size="big"
            onPress={() => saveOnce(handleStockBought)}
          />
        </View>
      ) : null}

      {/* Add item: choose products, or type something new */}
      <Sheet visible={addOpen} title={t("shopping.addItem")} onClose={() => setAddOpen(false)} scroll>
        <Button
          title={t("shopping.addProducts")}
          cartoon="catalogue"
          color="green"
          size="big"
          onPress={() => setPickerOpen(true)}
        />
        <Text style={styles.orText}>{t("shopping.orType")}</Text>
        <View style={styles.actions}>
          <Input
            label={t("shopping.whatToBuy")}
            placeholder={t("shopping.whatPlaceholder")}
            value={newName}
            onChangeText={(text) => {
              setNewName(text);
              setNameBad(null);
            }}
            shake={nameBad !== null ? nameBad.count : 0}
            error={nameBad !== null ? nameBad.message : null}
            containerStyle={styles.flex1}
          />
          <Input
            label={t("shopping.howMany")}
            keyboardType="number-pad"
            value={newQuantity}
            onChangeText={setNewQuantity}
            containerStyle={styles.quantityInput}
          />
        </View>
        <Input
          label={t("shopping.priceEach")}
          prefix="₱"
          keyboardType="decimal-pad"
          placeholder="0.00"
          value={newPrice}
          onChangeText={(text) => {
            setNewPrice(text);
            setPriceBad(null);
          }}
          shake={priceBad !== null ? priceBad.count : 0}
          error={priceBad !== null ? priceBad.message : null}
        />
        <Text style={styles.priceHint}>{t("shopping.priceLaterHint")}</Text>
        <Button title={t("shopping.add")} mIcon="playlist-add" color="green" outline style={styles.gapTop} onPress={() => saveOnce(handleAddTyped)} />
      </Sheet>

      {/* The budget for this trip */}
      <Sheet visible={budgetOpen} title={t("shopping.budgetTitle")} onClose={() => setBudgetOpen(false)}>
        <Text style={styles.priceHint}>{t("shopping.budgetHint")}</Text>
        <Input
          label={t("shopping.budgetLabel")}
          prefix="₱"
          keyboardType="decimal-pad"
          placeholder="0.00"
          value={budgetText}
          onChangeText={(text) => {
            setBudgetText(text);
            setBudgetBad(null);
          }}
          shake={budgetBad !== null ? budgetBad.count : 0}
          error={budgetBad !== null ? budgetBad.message : null}
          autoFocus
        />
        <Button title={t("shopping.saveBudget")} mIcon="check" color="green" style={styles.gapTop} onPress={handleSaveBudget} />
        {budget !== null ? (
          <Button title={t("shopping.clearBudget")} color="grey" outline style={styles.gapTop} onPress={() => saveBudget(null)} />
        ) : null}
      </Sheet>

      {/* The price of one list item */}
      <Sheet
        visible={priceItem !== null}
        title={priceItem !== null ? priceItem.name : t("shopping.priceTitle")}
        onClose={closePriceSheet}
      >
        {chainOn && chainTotal > 1 ? (
          <Text style={styles.priceHint}>{t("shopping.priceStep", { step: chainStep, total: chainTotal })}</Text>
        ) : null}
        <Text style={styles.priceHint}>
          {priceItem !== null && packSizeOf(priceItem) !== null && priceItem.packName !== null
            ? t("shopping.priceHintPack", { pack: packWord(priceItem.packName, 1) })
            : t("shopping.priceHint")}
        </Text>
        <Input
          label={
            priceItem !== null && packSizeOf(priceItem) !== null && priceItem.packName !== null
              ? t("shopping.pricePack", { pack: packWord(priceItem.packName, 1) })
              : t("shopping.priceEach")
          }
          prefix="₱"
          keyboardType="decimal-pad"
          placeholder="0.00"
          value={priceText}
          onChangeText={(text) => {
            setPriceText(text);
            setSheetPriceBad(null);
          }}
          shake={sheetPriceBad !== null ? sheetPriceBad.count : 0}
          error={sheetPriceBad !== null ? sheetPriceBad.message : null}
          autoFocus
        />
        <Button
          title={chainOn && chainStep < chainTotal ? t("shopping.saveAndNext") : t("shopping.savePrice")}
          mIcon="check"
          color="green"
          style={styles.gapTop}
          onPress={handleSavePrice}
        />
        {chainOn && chainStep < chainTotal ? (
          <Button title={t("shopping.skipPrice")} color="grey" outline style={styles.gapTop} onPress={handleSkipPrice} />
        ) : null}
        {priceItem !== null && priceItem.price !== null ? (
          // A typed price can be taken away again: back to the puhunan (or no price)
          <Button
            title={
              priceItem.cost !== null
                ? t("shopping.usePuhunan", { amount: formatPeso(priceItem.cost) })
                : t("shopping.clearPrice")
            }
            color="grey"
            outline
            style={styles.gapTop}
            onPress={() => saveOnce(() => savePrice(null))}
          />
        ) : null}
      </Sheet>

      <ProductPicker
        visible={pickerOpen}
        mode="restock"
        title={t("shopping.pickTitle")}
        confirmLabel={t("shopping.pickConfirm")}
        onCancel={() => setPickerOpen(false)}
        onConfirm={(picked) => saveOnce(() => handlePicked(picked))}
      />
      <Toast message={toast} onHide={() => setToast(null)} />
    </View>
  );
}

// One side of the small "pcs | case" switch on a shopping row
function UnitChip(props: { label: string; on: boolean; onPress: () => void }) {
  const styles = useStyles(makeStyles);
  return (
    <Pressable
      style={[styles.unitChip, props.on ? styles.unitChipOn : null]}
      onPress={props.onPress}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityState={{ selected: props.on }}
    >
      <Text style={[styles.unitText, props.on ? styles.unitTextOn : null]}>{props.label}</Text>
    </Pressable>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
    },
    content: {
      padding: 14,
      paddingBottom: 32,
    },
    flex1: {
      flex: 1,
    },
    gapTop: {
      marginTop: 10,
    },
    topCard: {
      padding: 16,
      borderRadius: radius.large + 2,
      marginBottom: 12,
    },
    topRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    topIcon: {
      width: 44,
      height: 44,
      borderRadius: 14,
      backgroundColor: colors.card, // a card-colored disc, so the cartoon's colors show on green
      alignItems: "center",
      justifyContent: "center",
    },
    topLabel: {
      fontSize: font(12),
      fontFamily: fonts.label,
      letterSpacing: 0.8,
      textTransform: "uppercase",
      color: colors.white,
      opacity: 0.85,
    },
    topValue: {
      fontSize: font(26),
      fontFamily: fonts.title,
      color: colors.white,
    },
    // The budget line on the green card
    budgetPill: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: 8,
      marginTop: 12,
      minHeight: 36,
      paddingVertical: 5,
      paddingLeft: 6,
      paddingRight: 10,
      borderRadius: 999,
      backgroundColor: "rgba(255, 255, 255, 0.2)",
    },
    budgetPillOver: {
      backgroundColor: colors.yellowBg,
    },
    budgetDisc: {
      width: 26,
      height: 26,
      borderRadius: 13,
      backgroundColor: colors.card,
      alignItems: "center",
      justifyContent: "center",
    },
    budgetText: {
      flexShrink: 1,
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.white,
    },
    budgetTextOver: {
      color: colors.orange,
    },
    topExtra: {
      marginTop: 12,
      paddingTop: 10,
      gap: 4,
      borderTopWidth: 1,
      borderTopColor: "rgba(255, 255, 255, 0.25)",
    },
    topExtraText: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.white,
    },
    noPriceRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      minHeight: 32,
    },
    priceLine: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.green,
      marginTop: 2,
    },
    addPrice: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.orange,
      marginTop: 2,
    },
    navRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 12,
    },
    navButton: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      minHeight: 38, // grows with Large / Extra large text
      borderRadius: radius.medium,
    },
    navText: {
      flexShrink: 1,
      fontSize: font(12),
      fontFamily: fonts.label,
    },
    pressed: {
      opacity: 0.7,
    },
    headerButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: colors.greenBg,
    },
    headerButtonText: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.green,
    },
    makeProduct: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: 4,
      marginTop: 6,
      paddingVertical: 6,
      paddingHorizontal: 10,
      borderRadius: radius.small,
      backgroundColor: colors.blueBg,
    },
    makeProductText: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.blue,
    },
    priceHint: {
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textSoft,
      marginBottom: 10,
    },
    topSub: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.white,
      opacity: 0.85,
    },
    actions: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 12,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 10,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow, // a soft shadow instead of a border
    },
    rowGap: {
      marginBottom: 8,
    },
    rowChecked: {
      backgroundColor: colors.greyBg,
      borderColor: colors.greyBg,
    },
    thumb: {
      width: 40,
      height: 40,
      borderRadius: 10,
    },
    thumbEmpty: {
      backgroundColor: colors.greyBg,
      alignItems: "center",
      justifyContent: "center",
    },
    name: {
      fontSize: font(14),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
    },
    // The line through it is drawn by StrikeText (it can animate)
    nameChecked: {
      color: colors.textMuted,
    },
    sub: {
      fontSize: font(11),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginTop: 1,
    },
    subStocked: {
      color: colors.green,
      fontFamily: fonts.label,
    },
    stepper: {
      flexDirection: "row",
      alignItems: "center",
    },
    stepButton: {
      width: 36,
      height: 36,
      borderRadius: 8,
      backgroundColor: colors.greyBg,
      alignItems: "center",
      justifyContent: "center",
    },
    stepPlus: {
      backgroundColor: colors.greenBg,
    },
    quantity: {
      minWidth: 26,
      textAlign: "center",
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
    },
    countBox: {
      alignItems: "center",
      gap: 4,
    },
    unitRow: {
      flexDirection: "row",
      gap: 4,
    },
    unitChip: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
    },
    unitChipOn: {
      borderColor: colors.green,
      backgroundColor: colors.greenBg,
    },
    unitText: {
      fontSize: font(11),
      fontFamily: fonts.label,
      color: colors.textMuted,
    },
    unitTextOn: {
      color: colors.green,
    },
    piecesNote: {
      fontSize: font(11),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
    quantityDone: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textMuted,
    },
    stockBar: {
      paddingHorizontal: 14,
      paddingTop: 10,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    footer: {
      marginTop: 8,
      gap: 10,
    },
    orText: {
      fontSize: font(13),
      color: colors.textMuted,
      textAlign: "center",
      marginVertical: 10,
    },
    quantityInput: {
      width: 90,
    },
  });
}

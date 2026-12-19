import { useSQLiteContext } from "expo-sqlite";
import { useTranslation } from "react-i18next";
import { useEffect, useRef, useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import Icon from "@/components/Icon";
import EmptyState from "@/components/EmptyState";
import Button from "@/components/Button";
import Input from "@/components/Input";
import SarrySays from "@/components/SarrySays";
import ExpiryChooser from "@/components/ExpiryChooser";
import KeyboardSafe from "@/components/KeyboardSafe";
import RepeatPressable from "@/components/RepeatPressable";
import { getAllProducts, getLastRestockAmounts, getSetting, Product, setSetting } from "@/db";
import { sarryAlert } from "@/dialog";
import { packWord, RestockPreset } from "@/packs";
import { cardShadow, fonts, formatPeso, parsePeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { productMatches } from "@/search";
import { useQuickClose } from "@/useQuickClose";

// One chosen product and how many (always in PIECES, also when restocking
// by the pack: 2 cases of 24 → quantity 48)
export type PickedItem = {
  product: Product;
  quantity: number;
};

type ProductPickerProps = {
  visible: boolean;
  title: string; // e.g. "What did Aling Nena take?"
  confirmLabel: string; // e.g. "Put on utang"
  onCancel: () => void;
  // expiresOn = the expiry date picked for this delivery ("2026-12-20"), or
  // null for "No date". Screens that don't ask for it can leave it out.
  // newCost = the new puhunan per piece typed in the "Puhunan per piece" box
  // (askCost only). The "?" makes it optional: it is undefined when the box
  // wasn't shown or the puhunan stayed the same. Screens that don't need it
  // can leave the third parameter out of their function.
  onConfirm: (items: PickedItem[], expiresOn: string | null, newCost?: number) => void;
  // "sell" (default): can't pick more than the stock, sold-out items can't be picked.
  // "restock": no limit, loose items are hidden (they have no stock to add to).
  mode?: "sell" | "restock";
  // Restock: products already picked when it opens (Low stock → Restock).
  // They're shown first. Without it the picker starts empty.
  preselect?: RestockPreset[];
  // The color of its job: green for selling and restocking (default), purple for utang
  accent?: "green" | "purple";
  // Restock: show the "Expires" row (only the product screen asks, for now)
  askExpiry?: boolean;
  // Restock from ONE product's screen: show only the preselected product, no
  // search and no draft, and the "Expires" box right under it (so the date
  // clearly belongs to that product)
  oneProduct?: boolean;
  // With oneProduct: a "Puhunan per piece" box, filled in with today's puhunan,
  // for when the supplier's price changed with this delivery
  askCost?: boolean;
};

// Restocking a big delivery takes a while. The counts are kept here while
// counting, so a closed app (a call, a dead battery) doesn't lose them.
const RESTOCK_DRAFT_KEY = "restock_draft";
type RestockDraft = {
  quantities: Record<number, number>;
  byPack: Record<number, boolean>;
};

// A popup to choose products and quantities, like a small shopping cart.
// It doesn't save anything itself: it hands the chosen items to the screen.
export default function ProductPicker(props: ProductPickerProps) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const accent = props.accent ?? "green";
  const accentColor = accent === "purple" ? colors.purple : colors.green;
  // Cancel hides the list first, so it goes at once (cancel() still does the real work)
  const { shown: popupShown, close } = useQuickClose(props.visible, cancel);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  // How many of each product: { productId: quantity }.
  // Record<number, number> = an object whose keys and values are numbers.
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  // Restocking: which products are counted in packs instead of pieces
  // ({ productId: true } = the − / + count cases)
  const [byPack, setByPack] = useState<Record<number, boolean>>({});
  // Restocking: pieces each product got last time ({ productId: pieces })
  const [lastAmounts, setLastAmounts] = useState<Record<number, number>>({});
  // Restock with askExpiry: the delivery's expiry date, null = No date
  const [expiresOn, setExpiresOn] = useState<string | null>(null);
  // askCost: what's typed in the puhunan box, and a wrong value's message
  const [costText, setCostText] = useState("");
  const [costBad, setCostBad] = useState<{ message: string; count: number } | null>(null);
  // Restocking: false until an old draft was checked, so the fresh (empty)
  // counts aren't written over it first
  const draftReadyRef = useRef(false);
  // true = closed with the phone's Back button: the counts are kept
  const keepDraftRef = useRef(false);

  // Each time the popup opens: load the products and start with an empty cart
  useEffect(() => {
    if (!props.visible) {
      return;
    }
    setSearch("");
    setExpiresOn(null); // every restock starts on "No date"
    setCostText("");
    setCostBad(null);
    // Start with the preselected products (or nothing)
    const startQuantities: Record<number, number> = {};
    const startByPack: Record<number, boolean> = {};
    for (const preset of props.preselect ?? []) {
      startQuantities[preset.productId] = preset.count;
      startByPack[preset.productId] = preset.byPack;
    }
    setQuantities(startQuantities);
    setByPack(startByPack);
    draftReadyRef.current = false;
    // One product's restock doesn't use the draft (that's for big deliveries)
    if (props.mode === "restock" && !props.oneProduct) {
      offerDraft(startQuantities, startByPack);
    }
    async function load() {
      try {
        const loaded = await getAllProducts(db);
        setProducts(loaded);
        // The puhunan box starts with the product's puhunan today
        // (empty when it has none yet)
        if (props.askCost && props.oneProduct) {
          const presetIds = (props.preselect ?? []).map((preset) => preset.productId);
          const product = loaded.find((p) => presetIds.includes(p.id));
          if (product !== undefined && product.cost !== null) {
            setCostText(String(product.cost));
          }
        }
        if (props.mode === "restock") {
          setLastAmounts(await getLastRestockAmounts(db));
        }
      } catch (error) {
        console.log("Couldn't load products:", error);
      }
    }
    load();
  }, [props.visible]);

  // Restocking: counts left from before the app closed? Ask to continue them.
  async function offerDraft(startQuantities: Record<number, number>, startByPack: Record<number, boolean>) {
    try {
      const saved = await getSetting(db, RESTOCK_DRAFT_KEY);
      if (saved !== null) {
        const draft: RestockDraft = JSON.parse(saved);
        // Object.values = the numbers in the object, without their keys
        const counted = Object.values(draft.quantities).filter((count) => count > 0).length;
        if (counted > 0) {
          sarryAlert(
            t("lowStock.draftTitle"),
            t("lowStock.draftMessage", { count: counted }),
            [
              { text: t("form.draftStartOver"), style: "destructive", onPress: () => clearDraft() },
              {
                text: t("form.draftContinue"),
                onPress: () => {
                  // The old counts, plus anything this restock started with
                  setQuantities({ ...draft.quantities, ...startQuantities });
                  setByPack({ ...draft.byPack, ...startByPack });
                  draftReadyRef.current = true;
                },
              },
            ],
            { cancelable: false }
          );
          return;
        }
      }
    } catch (error) {
      console.log("Couldn't read the restock draft:", error);
    }
    draftReadyRef.current = true;
  }

  function clearDraft() {
    draftReadyRef.current = true;
    setSetting(db, RESTOCK_DRAFT_KEY, null).catch((error) => console.log("Couldn't clear the restock draft:", error));
  }

  // Keep the counts while restocking, half a second after the last tap
  useEffect(() => {
    if (!props.visible || props.mode !== "restock" || !draftReadyRef.current) {
      return;
    }
    const timer = setTimeout(() => {
      const anyCounted = Object.values(quantities).some((count) => count > 0);
      const draft: RestockDraft = { quantities: quantities, byPack: byPack };
      setSetting(db, RESTOCK_DRAFT_KEY, anyCounted ? JSON.stringify(draft) : null).catch((error) =>
        console.log("Couldn't keep the restock draft:", error)
      );
    }, 500);
    return () => clearTimeout(timer);
  }, [quantities, byPack]);

  // Cancel and Confirm are the owner's own choice: the draft goes
  function cancel() {
    const keep = keepDraftRef.current;
    keepDraftRef.current = false;
    // oneProduct never made a draft, so it must not clear Home's draft either
    if (props.mode === "restock" && !props.oneProduct && !keep) {
      clearDraft();
    }
    props.onCancel();
  }

  // The phone's Back button is easy to swipe by mistake, so it closes the list
  // but keeps the counts. The next restock asks to continue them.
  function goBack() {
    keepDraftRef.current = true;
    const anyCounted = Object.values(quantities).some((count) => count > 0);
    if (props.mode === "restock" && !props.oneProduct && draftReadyRef.current && anyCounted) {
      // Save now: the half-second timer may not have saved the last tap yet
      const draft: RestockDraft = { quantities: quantities, byPack: byPack };
      setSetting(db, RESTOCK_DRAFT_KEY, JSON.stringify(draft)).catch((error) =>
        console.log("Couldn't keep the restock draft:", error)
      );
    }
    close();
  }

  // Is this product being counted in packs (restock only, and it has a pack)?
  function countsPacks(product: Product): boolean {
    return isRestock && product.packSize !== null && byPack[product.id] === true;
  }

  // The count on screen → pieces (2 cases of 24 = 48 pieces)
  function piecesFor(product: Product, count: number): number {
    if (countsPacks(product) && product.packSize !== null) {
      return count * product.packSize;
    }
    return count;
  }

  // Pcs ⇄ Case. The count starts again at 0, so 5 pieces never become 5 cases.
  function toggleUnit(product: Product) {
    setByPack({ ...byPack, [product.id]: !byPack[product.id] });
    setQuantities({ ...quantities, [product.id]: 0 });
  }

  function quantityOf(product: Product): number {
    return quantities[product.id] ?? 0; // ?? 0 = "0 if there's nothing yet"
  }

  // + and −. A NEW object each time (never change state directly).
  // { ...quantities } copies the old one, then one key gets the new number.
  const isRestock = props.mode === "restock";

  // setQuantities((current) => ...) = "start from the NEWEST counts": holding
  // + calls this many times before the screen redraws (RepeatPressable)
  function change(product: Product, by: number) {
    setQuantities((current) => {
      let next = (current[product.id] ?? 0) + by;
      if (next < 0) {
        next = 0;
      }
      if (!isRestock && product.trackStock && next > product.stock) {
        next = product.stock; // can't take more than what's on the shelf
      }
      return { ...current, [product.id]: next };
    });
  }

  // Restock chips: fewer − / + taps.
  // "+1 case": count in cases and add one (from pieces, it starts at 1 case)
  function addOnePack(product: Product) {
    if (countsPacks(product)) {
      change(product, 1);
      return;
    }
    setByPack({ ...byPack, [product.id]: true });
    setQuantities({ ...quantities, [product.id]: 1 });
  }

  // "Same as last time": last restock's pieces, shown in cases when they
  // make whole cases (48 pcs with cases of 24 → 2 cases)
  function applyLastAmount(product: Product, pieces: number) {
    const size = product.packSize;
    if (size !== null && size >= 2 && pieces % size === 0) {
      setByPack({ ...byPack, [product.id]: true });
      setQuantities({ ...quantities, [product.id]: pieces / size });
      return;
    }
    setByPack({ ...byPack, [product.id]: false });
    setQuantities({ ...quantities, [product.id]: pieces });
  }

  // The words on the "Last: 2 box" chip: the same amount applyLastAmount
  // will put in (whole cases when they fit, else pieces)
  function lastLabel(product: Product, pieces: number): string {
    const size = product.packSize;
    if (product.packName !== null && size !== null && size >= 2 && pieces % size === 0) {
      const count = pieces / size;
      return t("lowStock.lastAmount", { count: count, unit: packWord(product.packName, count) });
    }
    // "1 pc", not "1 pcs"
    return t("lowStock.lastAmount", { count: pieces, unit: pieces === 1 ? "pc" : "pcs" });
  }

  // Back to 0 in one tap (the − only takes off 1)
  function clearCount(product: Product) {
    setQuantities((current) => ({ ...current, [product.id]: 0 }));
  }

  // The products with a quantity above 0, and their total
  const picked: PickedItem[] = [];
  let total = 0;
  for (const product of products) {
    const quantity = quantityOf(product);
    if (quantity > 0) {
      picked.push({ product: product, quantity: piecesFor(product, quantity) });
      total = total + product.price * quantity;
    }
  }

  const searchText = search.trim().toLowerCase();
  // The products the screen opened this for (Low stock → Restock, a product's screen)
  const presetIds = (props.preselect ?? []).map((preset) => preset.productId);
  const shown = products.filter((p) => {
    if (isRestock && !p.trackStock) {
      return false; // loose items: nothing to restock
    }
    if (props.oneProduct) {
      return presetIds.includes(p.id); // only the product whose screen opened this
    }
    return productMatches(p, searchText);
  });
  // Preselected products first (the ones the screen opened this for)
  if (presetIds.length > 0) {
    shown.sort((a, b) => Number(presetIds.includes(b.id)) - Number(presetIds.includes(a.id)));
  }
  // Restock: the search bar only shows once the list is long (more than 8
  // products you can restock). The other pickers always show it.
  const restockable = products.filter((p) => p.trackStock).length;
  const showSearch = !props.oneProduct && (!isRestock || restockable > 8 || search !== "");
  // How many pieces in total (shown instead of pesos when restocking)
  let pieces = 0;
  for (const item of picked) {
    pieces = pieces + item.quantity;
  }

  // Restock from a product's screen: when does this delivery expire?
  // Starts on "No date", so a restock without a date is as fast as before.
  // One product: a card right under it. Otherwise: a strip above the total.
  const expiryBox =
    isRestock && props.askExpiry ? (
      <View style={props.oneProduct ? styles.expiryUnder : styles.expiryBox}>
        {props.oneProduct ? null : <Text style={styles.expiryTitle}>{t("expiry.title")}</Text>}
        <ExpiryChooser value={expiresOn} onChange={setExpiresOn} />
        {props.oneProduct ? <Text style={styles.expiryNote}>{t("expiry.optional")}</Text> : null}
      </View>
    ) : null;

  // One product with askCost: the puhunan per piece for this delivery
  const costBox =
    isRestock && props.oneProduct && props.askCost ? (
      <View style={styles.costUnder}>
        <Input
          label={t("product.restockCostLabel")}
          prefix="₱"
          placeholder="0.00"
          keyboardType="decimal-pad"
          value={costText}
          onChangeText={(text) => {
            setCostText(text);
            setCostBad(null);
          }}
          shake={costBad !== null ? costBad.count : 0}
          error={costBad !== null ? costBad.message : null}
        />
        <Text style={styles.expiryNote}>{t("product.restockCostNote")}</Text>
      </View>
    ) : null;

  // The new puhunan to save: a number, undefined (keep it), or null when
  // the typed text isn't a price (the box shakes and nothing is saved)
  function readNewCost(): number | undefined | null {
    if (!props.askCost || picked.length !== 1) {
      return undefined;
    }
    const text = costText.trim();
    if (text === "") {
      return undefined; // empty box: keep the puhunan as it is
    }
    const typed = parsePeso(text);
    if (Number.isNaN(typed) || typed <= 0) {
      setCostBad((before) => ({ message: t("product.restockCostBad"), count: before === null ? 1 : before.count + 1 }));
      return null;
    }
    const before = picked[0].product.cost;
    if (before !== null && Math.abs(before - typed) < 0.005) {
      return undefined; // the same as before: nothing changed
    }
    return typed;
  }

  return (
    <Modal visible={popupShown} animationType="none" onRequestClose={goBack}>
      {/* KeyboardSafe: while searching, the list gets shorter so the
          Confirm button stays above the keyboard (it used to hide behind it) */}
      <KeyboardSafe>
      {/* Fades in quickly; Cancel closes it at once */}
      <Animated.View entering={FadeIn.duration(120)} style={styles.screen}>
        <Text style={styles.title}>{props.title}</Text>
        {/* Restocking: Sarry carrying a box */}
        {isRestock ? (
          <SarrySays
            pose="restocking"
            size={44}
            text={props.oneProduct ? t("sarrySays.restockOneHint") : t("sarrySays.restockHint")}
          />
        ) : null}

        {/* Restocking with only a few products: no search bar needed.
            It stays if something is typed, so the text can be cleared. */}
        {showSearch ? (
          <View style={styles.searchBar}>
            <Icon name="search" size={18} color={colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder={t("essentials.search")}
              placeholderTextColor={colors.textMuted}
              value={search}
              onChangeText={setSearch}
            />
          </View>
        ) : null}

        <FlatList
          data={shown}
          keyExtractor={(item) => item.id.toString()}
          keyboardShouldPersistTaps="handled"
          // One product: its Expires card right under it
          // One product: its Expires card and the puhunan box right under it
          ListFooterComponent={
            props.oneProduct ? (
              <>
                {expiryBox}
                {costBox}
              </>
            ) : null
          }
          ListEmptyComponent={<EmptyState icon="search-outline" title={t("empty.noMatchTitle")} message={t("empty.pickerMessage")} />}
          renderItem={({ item }) => {
            const quantity = quantityOf(item);
            const soldOut = !isRestock && item.trackStock && item.stock === 0;
            return (
              <View style={[styles.row, quantity > 0 ? [styles.rowPicked, { borderColor: accentColor }] : null]}>
                <View style={styles.flex1}>
                  <Text style={styles.name} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.info}>
                    {item.price > 0 ? formatPeso(item.price) : t("priceAsk.setPrice")}
                    {item.trackStock ? ` · ${item.stock} left` : " · loose"}
                  </Text>
                  {/* Restocking: the quick chips (the pcs / box choice is under the count) */}
                  {isRestock ? (
                    <View style={styles.unitRow}>
                      {/* Quick chips: +1 case (or +10), Last: 2 box */}
                      <Pressable
                        style={({ pressed }) => [styles.quickChip, pressed ? styles.pressed : null]}
                        onPress={() =>
                          item.packName !== null && item.packSize !== null && item.packSize >= 2
                            ? addOnePack(item)
                            : change(item, countsPacks(item) ? 1 : 10)
                        }
                        hitSlop={8}
                        accessibilityRole="button"
                      >
                        <Text style={styles.quickText}>
                          {item.packName !== null && item.packSize !== null && item.packSize >= 2
                            ? t("lowStock.plusPack", { pack: packWord(item.packName, 1) })
                            : t("lowStock.plusTen")}
                        </Text>
                      </Pressable>
                      {lastAmounts[item.id] !== undefined ? (
                        <Pressable
                          style={({ pressed }) => [styles.quickChip, pressed ? styles.pressed : null]}
                          onPress={() => applyLastAmount(item, lastAmounts[item.id])}
                          hitSlop={8}
                          accessibilityRole="button"
                        >
                          <Text style={styles.quickText}>{lastLabel(item, lastAmounts[item.id])}</Text>
                        </Pressable>
                      ) : null}
                      {/* Only while something is counted: one tap back to 0 */}
                      {quantity > 0 ? (
                        <Pressable
                          onPress={() => clearCount(item)}
                          hitSlop={10}
                          accessibilityRole="button"
                          accessibilityLabel={t("lowStock.clearCount")}
                        >
                          <Text style={styles.clearText}>{t("lowStock.clearCount")}</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  ) : null}
                </View>
                {soldOut ? (
                  <Text style={styles.out}>out</Text>
                ) : (
                  <View style={styles.rightColumn}>
                  <View style={styles.stepper}>
                    {/* The same − / + as the rest of the app: grey less, green more */}
                    {/* Hold − / + to keep counting (RepeatPressable) */}
                    <RepeatPressable
                      style={styles.stepButton}
                      onStep={() => change(item, -1)}
                      hitSlop={7}
                      accessibilityLabel={t("home.less")}
                    >
                      {/* Dimmed at 0: nothing to take away (still there, same size) */}
                      <View style={quantity === 0 ? styles.dimmed : null}>
                        <Icon name="remove" size={20} color={colors.textSoft} />
                      </View>
                    </RepeatPressable>
                    <Text style={styles.quantity}>{quantity}</Text>
                    <RepeatPressable
                      style={[styles.stepButton, styles.stepPlus]}
                      onStep={() => change(item, 1)}
                      hitSlop={7}
                      accessibilityLabel={t("home.more")}
                    >
                      <Icon name="add" size={20} color={colors.green} />
                    </RepeatPressable>
                  </View>
                  {/* Restock, product with a pack: what is the count counting? */}
                  {isRestock && item.packName !== null && item.packSize !== null ? (
                    <>
                      <View style={styles.unitSwitch}>
                        <Pressable
                          style={[styles.unitSegment, !countsPacks(item) ? styles.unitChipOn : null]}
                          onPress={() => (countsPacks(item) ? toggleUnit(item) : null)}
                          hitSlop={{ top: 8, bottom: 8 }}
                          accessibilityRole="button"
                          accessibilityState={{ selected: !countsPacks(item) }}
                        >
                          <Text style={[styles.unitText, !countsPacks(item) ? styles.unitTextOn : null]}>pcs</Text>
                        </Pressable>
                        <Pressable
                          style={[styles.unitSegment, countsPacks(item) ? styles.unitChipOn : null]}
                          onPress={() => (countsPacks(item) ? null : toggleUnit(item))}
                          hitSlop={{ top: 8, bottom: 8 }}
                          accessibilityRole="button"
                          accessibilityState={{ selected: countsPacks(item) }}
                        >
                          <Text style={[styles.unitText, countsPacks(item) ? styles.unitTextOn : null]}>
                            {item.packName} {item.packSize}
                          </Text>
                        </Pressable>
                      </View>
                      {countsPacks(item) && quantity > 0 ? (
                        <Text style={styles.unitPieces}>= {piecesFor(item, quantity)} pcs</Text>
                      ) : null}
                    </>
                  ) : null}
                  </View>
                )}
              </View>
            );
          }}
        />

        {/* Many products: the Expires strip sits above the total */}
        {props.oneProduct ? null : expiryBox}

        {/* The total of what's chosen, and the buttons */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            {picked.length} product{picked.length === 1 ? "" : "s"}
          </Text>
          <Text style={[styles.total, { color: accentColor }]}>{isRestock ? `+${pieces} pcs` : formatPeso(total)}</Text>
        </View>
        <View style={styles.buttons}>
          <Button title={t("common.cancel")} color="grey" outline style={styles.flex1} onPress={close} />
          <Button
            title={props.confirmLabel}
            color={accent}
            disabled={picked.length === 0}
            style={styles.flex1}
            onPress={() => {
              const newCost = readNewCost();
              if (newCost === null) {
                return; // a wrong puhunan: the box shakes, the picker stays open
              }
              if (isRestock && !props.oneProduct) {
                clearDraft();
              }
              props.onConfirm(picked, isRestock && props.askExpiry ? expiresOn : null, newCost);
            }}
          />
        </View>
      </Animated.View>
      </KeyboardSafe>
    </Modal>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      padding: 16,
      paddingTop: 40,
      paddingBottom: 32,
      backgroundColor: colors.background,
    },
    title: {
      fontSize: font(20),
      fontFamily: fonts.title,
      color: colors.text,
      marginBottom: 10,
    },
    searchBar: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 12,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      marginBottom: 10,
      ...cardShadow,
    },
    searchInput: {
      flex: 1,
      paddingHorizontal: 8,
      paddingVertical: 9,
      fontSize: font(15),
      color: colors.text,
    },
    unitRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      gap: 6,
      marginTop: 6,
    },
    unitChipOn: {
      backgroundColor: colors.blue,
      borderColor: colors.blue,
    },
    unitText: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    unitTextOn: {
      color: colors.white,
    },
    pressed: {
      opacity: 0.7,
    },
    dimmed: {
      opacity: 0.35,
    },
    rightColumn: {
      alignItems: "flex-end",
      gap: 6,
    },
    // pcs | box: ONE joined switch (round chips are shortcuts, this is a choice)
    unitSwitch: {
      flexDirection: "row",
      borderRadius: radius.small,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
    },
    unitSegment: {
      paddingVertical: 4,
      paddingHorizontal: 10,
    },
    clearText: {
      marginLeft: "auto",
      paddingHorizontal: 6,
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.textMuted,
    },
    quickChip: {
      paddingVertical: 5,
      paddingHorizontal: 10,
      borderRadius: 999,
      backgroundColor: colors.greenBg,
    },
    quickText: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.green,
    },
    unitPieces: {
      fontSize: font(12),
      color: colors.blue,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      padding: 10,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      marginBottom: 6,
    },
    rowPicked: {
      borderWidth: 2,
      padding: 8, // 8 + the 2 of the border = the normal 10, so nothing shifts
    },
    flex1: {
      flex: 1,
    },
    name: {
      fontSize: font(15),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
    },
    info: {
      fontSize: font(13),
      color: colors.textMuted,
    },
    out: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.red,
    },
    stepper: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    // Looks 34, hitSlop 7 on each side makes it 48 to tap
    stepButton: {
      width: 34,
      height: 34,
      borderRadius: radius.small,
      backgroundColor: colors.greyBg,
      alignItems: "center",
      justifyContent: "center",
    },
    stepPlus: {
      backgroundColor: colors.greenBg,
    },
    quantity: {
      fontSize: font(17),
      fontFamily: fonts.money,
      color: colors.text,
      minWidth: 26,
      textAlign: "center",
    },
    expiryBox: {
      paddingTop: 10,
      paddingBottom: 6,
      borderTopWidth: 1,
      borderTopColor: colors.divider,
      gap: 8,
    },
    // One product's restock: the Expires line right under the product
    expiryUnder: {
      marginTop: 2,
      gap: 4,
    },
    costUnder: {
      marginTop: 12,
      gap: 4,
    },
    expiryNote: {
      fontSize: font(12),
      color: colors.textMuted,
      paddingHorizontal: 4,
    },
    expiryTitle: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
    },
    footer: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.divider,
    },
    footerText: {
      fontSize: font(14),
      color: colors.textSoft,
    },
    total: {
      fontSize: font(24),
      fontFamily: fonts.money,
    },
    buttons: {
      flexDirection: "row",
      gap: 8,
      marginTop: 10,
    },
  });
}

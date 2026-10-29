import Ionicons from "@expo/vector-icons/Ionicons";
import { useSQLiteContext } from "expo-sqlite";
import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import EmptyState from "@/components/EmptyState";
import Button from "@/components/Button";
import SarrySays from "@/components/SarrySays";
import { getAllProducts, Product } from "@/db";
import { RestockPreset } from "@/packs";
import { cardShadow, fonts, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { productMatches } from "@/search";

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
  onConfirm: (items: PickedItem[]) => void;
  // "sell" (default): can't pick more than the stock, sold-out items can't be picked.
  // "restock": no limit, loose items are hidden (they have no stock to add to).
  mode?: "sell" | "restock";
  // Restock: products already picked when it opens (Low stock → Restock).
  // They're shown first. Without it the picker starts empty.
  preselect?: RestockPreset[];
};

// A popup to choose products and quantities, like a small shopping cart.
// It doesn't save anything itself: it hands the chosen items to the screen.
export default function ProductPicker(props: ProductPickerProps) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  // How many of each product: { productId: quantity }.
  // Record<number, number> = an object whose keys and values are numbers.
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  // Restocking: which products are counted in packs instead of pieces
  // ({ productId: true } = the − / + count cases)
  const [byPack, setByPack] = useState<Record<number, boolean>>({});

  // Each time the popup opens: load the products and start with an empty cart
  useEffect(() => {
    if (!props.visible) {
      return;
    }
    setSearch("");
    // Start with the preselected products (or nothing)
    const startQuantities: Record<number, number> = {};
    const startByPack: Record<number, boolean> = {};
    for (const preset of props.preselect ?? []) {
      startQuantities[preset.productId] = preset.count;
      startByPack[preset.productId] = preset.byPack;
    }
    setQuantities(startQuantities);
    setByPack(startByPack);
    async function load() {
      try {
        setProducts(await getAllProducts(db));
      } catch (error) {
        console.log("Couldn't load products:", error);
      }
    }
    load();
  }, [props.visible]);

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

  function change(product: Product, by: number) {
    let next = quantityOf(product) + by;
    if (next < 0) {
      next = 0;
    }
    if (!isRestock && product.trackStock && next > product.stock) {
      next = product.stock; // can't take more than what's on the shelf
    }
    setQuantities({ ...quantities, [product.id]: next });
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
  const shown = products.filter((p) => {
    if (isRestock && !p.trackStock) {
      return false; // loose items: nothing to restock
    }
    return productMatches(p, searchText);
  });
  // Preselected products first (the ones the screen opened this for)
  const presetIds = (props.preselect ?? []).map((preset) => preset.productId);
  if (presetIds.length > 0) {
    shown.sort((a, b) => Number(presetIds.includes(b.id)) - Number(presetIds.includes(a.id)));
  }
  // How many pieces in total (shown instead of pesos when restocking)
  let pieces = 0;
  for (const item of picked) {
    pieces = pieces + item.quantity;
  }

  return (
    <Modal visible={props.visible} animationType="slide" onRequestClose={props.onCancel}>
      <View style={styles.screen}>
        <Text style={styles.title}>{props.title}</Text>
        {/* Restocking: Sarry carrying a box */}
        {isRestock ? <SarrySays pose="restocking" size={52} text={t("sarrySays.restockHint")} /> : null}

        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products…"
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={setSearch}
          />
        </View>

        <FlatList
          data={shown}
          keyExtractor={(item) => item.id.toString()}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={<EmptyState icon="search-outline" title={t("empty.noMatchTitle")} message={t("empty.pickerMessage")} />}
          renderItem={({ item }) => {
            const quantity = quantityOf(item);
            const soldOut = !isRestock && item.trackStock && item.stock === 0;
            return (
              <View style={[styles.row, quantity > 0 ? styles.rowPicked : null]}>
                <View style={styles.flex1}>
                  <Text style={styles.name} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.info}>
                    {formatPeso(item.price)}
                    {item.trackStock ? ` · ${item.stock} left` : " · loose"}
                  </Text>
                  {/* Restocking a product with a pack: count pieces or packs */}
                  {isRestock && item.packName !== null && item.packSize !== null ? (
                    <View style={styles.unitRow}>
                      <Pressable
                        style={[styles.unitChip, !countsPacks(item) ? styles.unitChipOn : null]}
                        onPress={() => (countsPacks(item) ? toggleUnit(item) : null)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: !countsPacks(item) }}
                      >
                        <Text style={[styles.unitText, !countsPacks(item) ? styles.unitTextOn : null]}>pcs</Text>
                      </Pressable>
                      <Pressable
                        style={[styles.unitChip, countsPacks(item) ? styles.unitChipOn : null]}
                        onPress={() => (countsPacks(item) ? null : toggleUnit(item))}
                        accessibilityRole="button"
                        accessibilityState={{ selected: countsPacks(item) }}
                      >
                        <Text style={[styles.unitText, countsPacks(item) ? styles.unitTextOn : null]}>
                          {item.packName} ({item.packSize})
                        </Text>
                      </Pressable>
                      {countsPacks(item) && quantity > 0 ? (
                        <Text style={styles.unitPieces}>= {piecesFor(item, quantity)} pcs</Text>
                      ) : null}
                    </View>
                  ) : null}
                </View>
                {soldOut ? (
                  <Text style={styles.out}>out</Text>
                ) : (
                  <View style={styles.stepper}>
                    <Pressable
                      style={styles.stepButton}
                      onPress={() => change(item, -1)}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={t("home.less")}
                    >
                      <Ionicons name="remove" size={20} color={colors.text} />
                    </Pressable>
                    <Text style={styles.quantity}>{quantity}</Text>
                    <Pressable
                      style={styles.stepButton}
                      onPress={() => change(item, 1)}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={t("home.more")}
                    >
                      <Ionicons name="add" size={20} color={colors.text} />
                    </Pressable>
                  </View>
                )}
              </View>
            );
          }}
        />

        {/* The total of what's chosen, and the buttons */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            {picked.length} product{picked.length === 1 ? "" : "s"}
          </Text>
          <Text style={styles.total}>{isRestock ? `+${pieces} pcs` : formatPeso(total)}</Text>
        </View>
        <View style={styles.buttons}>
          <Button title="Cancel" color="grey" outline style={styles.flex1} onPress={props.onCancel} />
          <Button
            title={props.confirmLabel}
            color={isRestock ? "blue" : "purple"}
            disabled={picked.length === 0}
            style={styles.flex1}
            onPress={() => props.onConfirm(picked)}
          />
        </View>
      </View>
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
      alignItems: "center",
      gap: 6,
      marginTop: 6,
    },
    unitChip: {
      paddingVertical: 3,
      paddingHorizontal: 10,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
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
      borderColor: colors.purple,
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
    stepButton: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: colors.greyBg,
      alignItems: "center",
      justifyContent: "center",
    },
    quantity: {
      fontSize: font(17),
      fontFamily: fonts.money,
      color: colors.text,
      minWidth: 26,
      textAlign: "center",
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
      color: colors.purple,
    },
    buttons: {
      flexDirection: "row",
      gap: 8,
      marginTop: 10,
    },
  });
}

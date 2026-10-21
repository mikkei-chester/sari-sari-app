import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import {
  archiveProduct,
  countStock,
  getLastCount,
  getProductById,
  LastCount,
  Product,
  sell,
  setFavorite,
} from "@/db";
import Button from "@/components/Button";
import Card from "@/components/Card";
import KeyboardSafe from "@/components/KeyboardSafe";
import { usePinGate } from "@/components/PinGate";
import { photoUri } from "@/photos";
import { formatPeso, radius } from "@/theme";
import { packBreakdown } from "@/packs";
import { Theme, useStyles, useTheme } from "@/useTheme";

// This file is the route "/product/[id]".
// The [id] in the file name is a placeholder: "/product/3" opens this screen with id = "3".
export default function ProductDetailScreen() {
  const { colors, simpleMode } = useTheme();
  const styles = useStyles(makeStyles);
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

  async function loadProduct() {
    try {
      const found = await getProductById(db, id);
      setProduct(found);
      const count = await getLastCount(db, id);
      setLastCount(count);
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
      Alert.alert("Invalid amount", "Type how much the customer pays, bigger than 0.");
      return;
    }

    try {
      // quantity 1, price = the typed amount (see `amount?` in db.ts sell)
      await sell(db, product, 1, amount);
      setAmountText("");
      Alert.alert("Sold", `${product.name} for ${formatPeso(amount)}`);
      await loadProduct();
    } catch (error) {
      Alert.alert("Couldn't sell", String(error));
    }
  }

  async function handleSell() {
    if (product === null) {
      return;
    }
    try {
      await sell(db, product, quantity);
      setQuantity(1); // ready for the next customer
      await loadProduct(); // show the new stock
    } catch (error) {
      Alert.alert("Couldn't sell", String(error));
    }
  }

  async function handleSaveCount() {
    const counted = parseInt(countText, 10);
    if (isNaN(counted) || counted < 0) {
      Alert.alert("Invalid count", "Type how many are on the shelf (0 or more).");
      return;
    }

    try {
      const difference = await countStock(db, id, counted);
      setCounting(false);
      setCountText("");
      await loadProduct();

      // Tell what the count found
      if (difference < 0) {
        Alert.alert(
          "Count saved",
          `${-difference} missing: sold or taken without being recorded.`
        );
      } else if (difference > 0) {
        Alert.alert("Count saved", `${difference} more than the app expected.`);
      } else {
        Alert.alert("Count saved", "Matches the app exactly. 👍");
      }
    } catch (error) {
      Alert.alert("Couldn't save the count", String(error));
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
      Alert.alert("Couldn't save", String(error));
    }
  }

  // Ask first, because a wrong tap here would hide a product.
  // Alert.alert can take a list of buttons. Each button can have an
  // onPress function that runs when it's tapped.
  function confirmRemove() {
    Alert.alert(
      "Remove product?",
      "It disappears from the lists. Its past sales are kept.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Remove", style: "destructive", onPress: handleRemove },
      ]
    );
  }

  async function handleRemove() {
    try {
      await archiveProduct(db, id);
      router.back(); // back to the list, which reloads without this product
    } catch (error) {
      Alert.alert("Couldn't remove", String(error));
    }
  }

  // Still loading: show nothing yet
  if (!loaded) {
    return null;
  }

  if (product === null) {
    return (
      <View style={styles.screen}>
        <Text style={styles.small}>Product not found.</Text>
      </View>
    );
  }

  // Loose items (trackStock false) are never low or sold out
  const isLow = product.trackStock && product.stock <= product.lowStockLevel;
  const isSoldOut = product.trackStock && product.stock === 0;
  const total = product.price * quantity;

  // Text for the last count, e.g. "2026-10-18 14:05 · 3 missing"
  let lastCountText = "never";
  if (lastCount !== null) {
    const diff = lastCount.counted - lastCount.expected;
    let diffText = "matched";
    if (diff < 0) {
      diffText = `${-diff} missing`;
    } else if (diff > 0) {
      diffText = `${diff} extra`;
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
              <Pressable onPress={toggleFavorite} hitSlop={10}>
                <Ionicons
                  name={product.favorite ? "star" : "star-outline"}
                  size={26}
                  color={product.favorite ? colors.yellow : colors.textMuted}
                />
              </Pressable>
            ),
          }}
        />

        {/* ── Top card: photo, name, price, pills ── */}
        <Card style={styles.topCard}>
          {product.photo !== null ? (
            <Image source={{ uri: photoUri(product.photo) }} style={styles.photo} />
          ) : (
            <View style={styles.photoEmpty}>
              <Text style={styles.photoLetter}>{product.name.charAt(0).toUpperCase()}</Text>
            </View>
          )}
          <Text style={styles.name}>{product.name}</Text>
          <Text style={styles.price}>{formatPeso(product.price)}</Text>
          <View style={styles.pillRow}>
            {!product.trackStock ? (
              <Text style={[styles.pill, styles.pillGrey]}>loose item</Text>
            ) : isSoldOut ? (
              <Text style={[styles.pill, styles.pillRed]}>out of stock</Text>
            ) : isLow ? (
              <Text style={[styles.pill, styles.pillRed]}>{product.stock} left · low</Text>
            ) : (
              <Text style={[styles.pill, styles.pillGreen]}>{product.stock} in stock</Text>
            )}
            {product.category !== null ? (
              <Text style={[styles.pill, styles.pillGrey]}>{product.category}</Text>
            ) : null}
            {product.barcode !== null ? (
              <View style={styles.barcodePill}>
                <Ionicons name="barcode-outline" size={14} color={colors.textSoft} />
                <Text style={styles.barcodeText}>{product.barcode}</Text>
              </View>
            ) : null}
          </View>
        </Card>

        {/* ── Sell card ── */}
        <Card>
          <Text style={styles.cardTitle}>Sell</Text>

          {/* Quantity picker: –  3  + */}
          <View style={styles.quantityRow}>
            <Pressable style={styles.quantityButton} onPress={decreaseQuantity}>
              <Ionicons name="remove" size={28} color={colors.text} />
            </Pressable>
            <Text style={styles.quantity}>{quantity}</Text>
            <Pressable style={styles.quantityButton} onPress={increaseQuantity}>
              <Ionicons name="add" size={28} color={colors.text} />
            </Pressable>
          </View>

          <Button
            title={isSoldOut ? "Out of stock" : `Sell ${quantity} · ${formatPeso(total)}`}
            icon="cart-outline"
            color="green"
            size="big"
            disabled={isSoldOut}
            onPress={handleSell}
          />

          {/* Loose items can also be sold by peso amount */}
          {!product.trackStock ? (
            <>
              <Text style={styles.label}>Or sell by amount (e.g. ice ₱10)</Text>
              <View style={styles.inputRow}>
                <TextInput
                  style={styles.input}
                  placeholder="₱ the customer pays"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="decimal-pad"
                  value={amountText}
                  onChangeText={setAmountText}
                />
                <Button title="Sell" color="green" style={styles.gapLeft} onPress={handleSellAmount} />
              </View>
            </>
          ) : null}
        </Card>

        {/* ── Stock and money card: number tiles ── */}
        <Card>
          <Text style={styles.cardTitle}>{product.trackStock ? "Stock and money" : "Money"}</Text>
          <View style={styles.statRow}>
            {product.trackStock ? (
              <View style={styles.stat}>
                <Text style={styles.statLabel}>In stock</Text>
                <Text style={[styles.statValue, isLow ? { color: colors.red } : null]}>
                  {product.stock}
                </Text>
                {/* Bought by the pack: how many full packs that is */}
                {packBreakdown(product.stock, product.packName, product.packSize) !== null ? (
                  <Text style={styles.statSub}>{packBreakdown(product.stock, product.packName, product.packSize)}</Text>
                ) : null}
              </View>
            ) : null}
            {product.trackStock ? (
              <View style={styles.stat}>
                <Text style={styles.statLabel}>Alert at</Text>
                <Text style={styles.statValue}>{product.lowStockLevel}</Text>
              </View>
            ) : null}
            {simpleMode ? null : (
              <View style={styles.stat}>
                <Text style={styles.statLabel}>Tubo each</Text>
                <Text style={[styles.statValue, { color: colors.blue }]}>
                  {product.cost !== null ? formatPeso(product.price - product.cost) : "—"}
                </Text>
              </View>
            )}
          </View>
          <Text style={styles.small}>
            {simpleMode
              ? ""
              : product.cost !== null
                ? `Puhunan ${formatPeso(product.cost)} each.`
                : "No puhunan entered yet (Edit to add it)."}
            {product.trackStock ? "" : " Loose item: sales are saved, stock is not counted."}
          </Text>

          {/* Count the shelf: open box → type the real number → Save */}
          {product.trackStock ? (
            <>
              <Text style={styles.small}>Last shelf count: {lastCountText}</Text>
              {counting ? (
                <View style={styles.inputRow}>
                  <TextInput
                    style={styles.input}
                    placeholder="How many on the shelf?"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="number-pad"
                    autoFocus
                    value={countText}
                    onChangeText={setCountText}
                  />
                  <Button title="Save" color="blue" style={styles.gapLeft} onPress={handleSaveCount} />
                  <Button
                    title=""
                    icon="close"
                    color="grey"
                    outline
                    style={styles.gapLeft}
                    onPress={() => setCounting(false)}
                  />
                </View>
              ) : (
                <Button
                  title="Count shelf"
                  icon="clipboard-outline"
                  color="blue"
                  outline
                  size="small"
                  style={styles.countButton}
                  onPress={() => setCounting(true)}
                />
              )}
            </>
          ) : null}
        </Card>

        {/* ── Edit / Remove (need the owner PIN if one is set) ── */}
        <View style={styles.actionRow}>
          <Button
            title="Edit"
            icon="create-outline"
            color="blue"
            outline
            style={styles.flex1}
            onPress={() =>
              askPin(() => router.push({ pathname: "/edit/[id]", params: { id: product.id } }))
            }
          />
          <Button
            title="Remove"
            icon="trash-outline"
            color="red"
            outline
            style={styles.flex1}
            onPress={() => askPin(confirmRemove)}
          />
        </View>
        {pinModal}
      </ScrollView>
    </KeyboardSafe>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    statSub: {
      fontSize: font(11),
      color: colors.textSoft,
      marginTop: 2,
    },
    screen: {
      padding: 16,
      paddingBottom: 40,
    },
    topCard: {
      alignItems: "center",
    },
    photo: {
      width: 150,
      height: 150,
      borderRadius: radius.large,
      marginBottom: 12,
    },
    photoEmpty: {
      width: 96,
      height: 96,
      borderRadius: 48,
      backgroundColor: colors.greenBg,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 12,
    },
    photoLetter: {
      fontSize: font(40),
      fontWeight: "bold",
      color: colors.green,
    },
    name: {
      fontSize: font(22),
      fontWeight: "bold",
      color: colors.text,
      textAlign: "center",
    },
    price: {
      fontSize: font(30),
      fontWeight: "bold",
      color: colors.green,
      marginTop: 2,
    },
    pillRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "center",
      gap: 8,
      marginTop: 8,
    },
    pill: {
      fontSize: font(13),
      fontWeight: "bold",
      paddingVertical: 3,
      paddingHorizontal: 10,
      borderRadius: 999,
      overflow: "hidden", // keeps the round corners on Text
    },
    pillGreen: {
      color: colors.green,
      backgroundColor: colors.greenBg,
    },
    pillRed: {
      color: colors.red,
      backgroundColor: colors.redBg,
    },
    pillGrey: {
      color: colors.textSoft,
      backgroundColor: colors.greyBg,
    },
    barcodePill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingVertical: 3,
      paddingHorizontal: 10,
      borderRadius: 999,
      backgroundColor: colors.greyBg,
    },
    barcodeText: {
      fontSize: font(13),
      color: colors.textSoft,
    },
    cardTitle: {
      fontSize: font(16),
      fontWeight: "bold",
      color: colors.text,
      marginBottom: 8,
    },
    quantityRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 12,
    },
    quantityButton: {
      width: 56,
      height: 56,
      borderRadius: 28, // half the width = a circle
      backgroundColor: colors.greyBg,
      alignItems: "center",
      justifyContent: "center",
    },
    quantity: {
      fontSize: font(32),
      fontWeight: "bold",
      color: colors.text,
      minWidth: 80,
      textAlign: "center",
    },
    label: {
      fontSize: font(14),
      color: colors.textMuted,
      marginTop: 14,
      marginBottom: 6,
    },
    inputRow: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 8,
    },
    input: {
      flex: 1,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.medium,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: font(16),
      color: colors.text,
      backgroundColor: colors.card,
    },
    gapLeft: {
      marginLeft: 8,
    },
    statRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 8,
    },
    stat: {
      flex: 1,
      padding: 10,
      borderRadius: radius.medium,
      backgroundColor: colors.background,
    },
    statLabel: {
      fontSize: font(12),
      color: colors.textMuted,
    },
    statValue: {
      fontSize: font(20),
      fontWeight: "bold",
      color: colors.text,
      marginTop: 2,
    },
    small: {
      fontSize: font(13),
      color: colors.textMuted,
      marginTop: 4,
    },
    countButton: {
      alignSelf: "flex-start", // only as wide as its text
      marginTop: 10,
    },
    actionRow: {
      flexDirection: "row",
      gap: 10,
    },
    flex1: {
      flex: 1,
    },
  });
}

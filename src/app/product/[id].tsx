import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  archiveProduct,
  countStock,
  getLastCount,
  getProductById,
  LastCount,
  Product,
  sell,
} from "@/db";
import { usePinGate } from "@/components/PinGate";
import { photoUri } from "@/photos";
import { colors, formatPeso } from "@/theme";

// This file is the route "/product/[id]".
// The [id] in the file name is a placeholder: "/product/3" opens this screen with id = "3".
export default function ProductDetailScreen() {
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
        <Text style={styles.label}>Product not found.</Text>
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
    // ScrollView: the screen is long, and the count box needs room for the keyboard
    <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
      {/* Puts the product's name in the header at the top */}
      <Stack.Screen options={{ title: product.name }} />

      {product.photo !== null ? (
        <Image source={{ uri: photoUri(product.photo) }} style={styles.photo} />
      ) : null}

      <Text style={styles.name}>{product.name}</Text>

      <Text style={styles.label}>Price</Text>
      <Text style={styles.value}>{formatPeso(product.price)}</Text>
      {/* Cost and profit per piece, only when a cost was entered */}
      {product.cost !== null ? (
        <Text style={styles.small}>
          cost {formatPeso(product.cost)} · profit {formatPeso((product.price - product.cost))} each
        </Text>
      ) : (
        <Text style={styles.small}>no cost entered (Edit to add puhunan)</Text>
      )}

      {/* Stock, shelf count and low-stock alert only matter when we track stock */}
      {product.trackStock ? (
        <>
          <Text style={styles.label}>In stock</Text>
          <Text style={isLow ? styles.lowValue : styles.value}>{product.stock}</Text>
          <Text style={styles.small}>Last shelf count: {lastCountText}</Text>

          {/* Count the shelf: open box → type the real number → Save */}
          {counting ? (
            <View style={styles.countBox}>
              <TextInput
                style={styles.countInput}
                placeholder="How many on the shelf?"
                keyboardType="number-pad"
                autoFocus
                value={countText}
                onChangeText={setCountText}
              />
              <Pressable style={styles.smallBlueButton} onPress={handleSaveCount}>
                <Text style={styles.editButtonText}>Save</Text>
              </Pressable>
              <Pressable style={styles.smallGreyButton} onPress={() => setCounting(false)}>
                <Text style={styles.editButtonText}>Cancel</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable style={styles.countButton} onPress={() => setCounting(true)}>
              <Text style={styles.countButtonText}>Count shelf</Text>
            </Pressable>
          )}

          <Text style={styles.label}>Low-stock alert at</Text>
          <Text style={styles.value}>{product.lowStockLevel}</Text>
        </>
      ) : (
        <Text style={styles.small}>Loose item: sales are saved, stock isn't counted.</Text>
      )}

      <Text style={styles.label}>Barcode</Text>
      <Text style={styles.barcode}>{product.barcode !== null ? product.barcode : "none"}</Text>

      {/* Loose items can also be sold by peso amount */}
      {!product.trackStock ? (
        <>
          <Text style={styles.label}>Sell by amount</Text>
          <View style={styles.countBox}>
            <TextInput
              style={styles.countInput}
              placeholder="₱ the customer pays (e.g. 10)"
              keyboardType="decimal-pad"
              value={amountText}
              onChangeText={setAmountText}
            />
            <Pressable style={styles.smallBlueButton} onPress={handleSellAmount}>
              <Text style={styles.editButtonText}>Sell</Text>
            </Pressable>
          </View>
          <Text style={styles.small}>Or sell at the normal price below.</Text>
        </>
      ) : null}

      {/* Quantity picker: –  3  + */}
      <View style={styles.quantityRow}>
        <Pressable style={styles.quantityButton} onPress={decreaseQuantity}>
          <Text style={styles.quantityButtonText}>–</Text>
        </Pressable>
        <Text style={styles.quantity}>{quantity}</Text>
        <Pressable style={styles.quantityButton} onPress={increaseQuantity}>
          <Text style={styles.quantityButtonText}>+</Text>
        </Pressable>
      </View>

      <Pressable
        style={isSoldOut ? styles.sellButtonDisabled : styles.sellButton}
        disabled={isSoldOut}
        onPress={handleSell}
      >
        <Text style={styles.editButtonText}>
          {isSoldOut ? "Out of stock" : `Sell ${quantity} · ${formatPeso(total)}`}
        </Text>
      </Pressable>

      <Pressable
        style={styles.editButton}
        onPress={() =>
          askPin(() => router.push({ pathname: "/edit/[id]", params: { id: product.id } }))
        }
      >
        <Text style={styles.editButtonText}>Edit</Text>
      </Pressable>

      <Pressable style={styles.removeButton} onPress={() => askPin(confirmRemove)}>
        <Text style={styles.editButtonText}>Remove</Text>
      </Pressable>
      {pinModal}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    padding: 16,
    paddingBottom: 40,
  },
  small: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 4,
  },
  countButton: {
    alignSelf: "flex-start", // only as wide as its text
    marginTop: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.blue,
  },
  countButtonText: {
    color: colors.blue,
    fontWeight: "bold",
  },
  countBox: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
  },
  countInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 16,
  },
  smallBlueButton: {
    marginLeft: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: colors.blue,
  },
  smallGreyButton: {
    marginLeft: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: colors.textMuted,
  },
  photo: {
    width: 160,
    height: 160,
    borderRadius: 12,
    alignSelf: "center",
    marginBottom: 12,
  },
  name: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 16,
  },
  value: {
    fontSize: 22,
    fontWeight: "bold",
  },
  barcode: {
    fontSize: 16,
    color: colors.text,
  },
  lowValue: {
    fontSize: 22,
    fontWeight: "bold",
    color: colors.red,
  },
  quantityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 32,
  },
  quantityButton: {
    width: 56,
    height: 56,
    borderRadius: 28, // half the width = a circle
    backgroundColor: colors.dividerLight,
    alignItems: "center",
    justifyContent: "center",
  },
  quantityButtonText: {
    fontSize: 28,
    fontWeight: "bold",
  },
  quantity: {
    fontSize: 32,
    fontWeight: "bold",
    minWidth: 80,
    textAlign: "center",
  },
  sellButton: {
    marginTop: 16,
    paddingVertical: 16,
    borderRadius: 8,
    backgroundColor: colors.green,
    alignItems: "center",
  },
  sellButtonDisabled: {
    marginTop: 16,
    paddingVertical: 16,
    borderRadius: 8,
    backgroundColor: colors.disabled,
    alignItems: "center",
  },
  editButton: {
    marginTop: 32,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: colors.blue,
    alignItems: "center",
  },
  removeButton: {
    marginTop: 12,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: colors.red,
    alignItems: "center",
  },
  editButtonText: {
    color: colors.white,
    fontWeight: "bold",
    fontSize: 16,
  },
});

import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from "react-native";

import BarcodeScanner from "@/components/BarcodeScanner";
import { getActiveProductByBarcode, sell, undoSale } from "@/db";

// One line on the "This customer" list
type SoldItem = {
  saleId: number;
  productId: number;
  name: string;
  price: number;
};

// How long the camera rests after each scan (milliseconds). 2000 = 2 seconds.
// Long enough to move the item away so one scan doesn't sell twice.
const PAUSE_MS = 2000;

// This file is the route "/sell": every scan sells 1.
export default function SellScreen() {
  const db = useSQLiteContext();

  // Is the camera looking for a code right now?
  const [scanning, setScanning] = useState(true);
  // What happened with the last scan (shown under the camera)
  const [message, setMessage] = useState("Scan an item to sell it.");
  const [messageIsError, setMessageIsError] = useState(false);
  // An unknown code we can offer to add. null = none.
  const [unknownCode, setUnknownCode] = useState<string | null>(null);
  // Everything sold to the current customer
  const [items, setItems] = useState<SoldItem[]>([]);

  // After a pause, turn the camera back on.
  // setTimeout(fn, ms) asks JavaScript to run fn later. The app keeps running
  // meanwhile (the event loop runs it when the time is up).
  // The `return` function runs if the screen closes first, so the timer is cancelled.
  useEffect(() => {
    if (scanning || unknownCode !== null) {
      return; // camera already on, or waiting for the user to decide
    }
    const timer = setTimeout(() => {
      setScanning(true);
    }, PAUSE_MS);
    return () => clearTimeout(timer);
  }, [scanning, unknownCode]);

  async function handleScanned(code: string) {
    setScanning(false); // rest the camera (the effect above turns it back on)
    try {
      const product = await getActiveProductByBarcode(db, code);

      if (product === null) {
        setUnknownCode(code);
        setMessage(`Unknown barcode: ${code}`);
        setMessageIsError(true);
        return;
      }

      const saleId = await sell(db, product, 1);
      if (saleId === null) {
        setMessage(`${product.name} is OUT of stock in the app. Not sold.`);
        setMessageIsError(true);
        return;
      }

      // Add to this customer's list: a NEW array with the new item at the end
      const newItem: SoldItem = {
        saleId: saleId,
        productId: product.id,
        name: product.name,
        price: product.price,
      };
      setItems([...items, newItem]);
      if (product.trackStock) {
        setMessage(`Sold 1 × ${product.name} · ${product.stock - 1} left`);
      } else {
        setMessage(`Sold 1 × ${product.name}`);
      }
      setMessageIsError(false);
    } catch (error) {
      setMessage(`Couldn't sell: ${String(error)}`);
      setMessageIsError(true);
    }
  }

  // Undo the last item on this customer's list
  async function handleUndo() {
    if (items.length === 0) {
      return;
    }
    const last = items[items.length - 1];
    try {
      await undoSale(db, {
        id: last.saleId,
        productId: last.productId,
        productName: last.name,
        quantity: 1,
      });
      // .slice(0, -1) = a new array without the last item
      setItems(items.slice(0, -1));
      setMessage(`Undone: ${last.name}`);
      setMessageIsError(false);
    } catch (error) {
      Alert.alert("Couldn't undo", String(error));
    }
  }

  function newCustomer() {
    setItems([]);
    setMessage("Scan an item to sell it.");
    setMessageIsError(false);
  }

  function skipUnknown() {
    setUnknownCode(null); // the effect turns the camera back on after the pause
    setMessage("Scan an item to sell it.");
    setMessageIsError(false);
  }

  // Add up this customer's total
  let total = 0;
  for (const item of items) {
    total = total + item.price;
  }

  return (
    <View style={styles.screen}>
      <View style={styles.cameraArea}>
        {scanning ? (
          <BarcodeScanner onScanned={handleScanned} />
        ) : (
          <View style={styles.pausedBox}>
            <Text style={styles.paused}>…</Text>
          </View>
        )}
      </View>

      <Text style={messageIsError ? styles.errorMessage : styles.message}>{message}</Text>

      {/* Unknown code: offer to add it (selling stops until a choice is made) */}
      {unknownCode !== null ? (
        <View style={styles.buttons}>
          <Pressable
            style={styles.addButton}
            onPress={() => {
              const code = unknownCode;
              skipUnknown();
              router.push({ pathname: "/add", params: { barcode: code } });
            }}
          >
            <Text style={styles.buttonText}>Add product</Text>
          </Pressable>
          <Pressable style={styles.greyButton} onPress={skipUnknown}>
            <Text style={styles.buttonText}>Skip</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.customer}>
        <Text style={styles.customerTitle}>
          This customer: {items.length} item{items.length === 1 ? "" : "s"}
        </Text>
        <Text style={styles.total}>₱{total.toFixed(2)}</Text>
      </View>

      <FlatList
        style={styles.list}
        // Newest on top: a reversed COPY (.reverse() alone would change `items`)
        data={[...items].reverse()}
        keyExtractor={(item) => item.saleId.toString()}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.itemName}>{item.name}</Text>
            <Text>₱{item.price.toFixed(2)}</Text>
          </View>
        )}
      />

      <View style={styles.buttons}>
        <Pressable
          style={items.length === 0 ? styles.disabledButton : styles.greyButton}
          disabled={items.length === 0}
          onPress={handleUndo}
        >
          <Text style={styles.buttonText}>Undo last</Text>
        </Pressable>
        <Pressable style={styles.blueButton} onPress={newCustomer}>
          <Text style={styles.buttonText}>New customer</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingBottom: 24,
  },
  cameraArea: {
    height: 320,
    backgroundColor: "#000",
    // No alignItems here! "center" stops the camera from stretching,
    // so it ended up 0 pixels wide (black box). See vault bug note.
  },
  pausedBox: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  paused: {
    color: "#fff",
    fontSize: 32,
  },
  message: {
    fontSize: 16,
    textAlign: "center",
    padding: 12,
    color: "#2e7d32", // green
    fontWeight: "bold",
  },
  errorMessage: {
    fontSize: 16,
    textAlign: "center",
    padding: 12,
    color: "#d32f2f", // red
    fontWeight: "bold",
  },
  customer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#f2f2f2",
  },
  customerTitle: {
    fontSize: 16,
  },
  total: {
    fontSize: 24,
    fontWeight: "bold",
  },
  list: {
    flex: 1,
    paddingHorizontal: 16,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  itemName: {
    flex: 1,
  },
  buttons: {
    flexDirection: "row",
    justifyContent: "center",
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  addButton: {
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: "#2e7d32", // green
    alignItems: "center",
  },
  blueButton: {
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: "#1565c0", // blue
    alignItems: "center",
  },
  greyButton: {
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: "#777",
    alignItems: "center",
  },
  disabledButton: {
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: "#bbb",
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
});

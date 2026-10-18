import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { Alert, FlatList, Modal, Pressable, StyleSheet, Text, View } from "react-native";

import BarcodeScanner from "@/components/BarcodeScanner";
import {
  addUtangEntry,
  CustomerWithBalance,
  getActiveProductByBarcode,
  getCustomersWithBalance,
  sell,
  undoSale,
} from "@/db";
import { colors, formatPeso } from "@/theme";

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
  // The "Put on utang" customer list: open or not, and who's on it
  const [pickerOpen, setPickerOpen] = useState(false);
  const [customers, setCustomers] = useState<CustomerWithBalance[]>([]);

  // After a pause, turn the camera back on.
  // setTimeout(fn, ms) asks JavaScript to run fn later. The app keeps running
  // meanwhile (the event loop runs it when the time is up).
  // The `return` function runs if the screen closes first, so the timer is cancelled.
  useEffect(() => {
    if (scanning || unknownCode !== null || pickerOpen) {
      return; // camera already on, or waiting for the user to decide
    }
    const timer = setTimeout(() => {
      setScanning(true);
    }, PAUSE_MS);
    return () => clearTimeout(timer);
  }, [scanning, unknownCode, pickerOpen]);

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

  // Open the customer list (camera pauses while it's open)
  async function openPicker() {
    try {
      const loaded = await getCustomersWithBalance(db);
      setCustomers(loaded);
      setScanning(false);
      setPickerOpen(true);
    } catch (error) {
      Alert.alert("Couldn't load customers", String(error));
    }
  }

  // Turn this customer's items into one line, e.g. "Coke Mismo ×2, Skyflakes"
  function describeItems(): string {
    // Count how many of each name. `counts` is a normal local array
    // (not state), so changing it here is fine.
    const counts: { name: string; count: number }[] = [];
    for (const item of items) {
      // .find gives the first match, or undefined if there is none
      const existing = counts.find((c) => c.name === item.name);
      if (existing !== undefined) {
        existing.count = existing.count + 1;
      } else {
        counts.push({ name: item.name, count: 1 });
      }
    }

    const parts = counts.map((c) => {
      return c.count > 1 ? `${c.name} ×${c.count}` : c.name;
    });
    // .join(", ") glues the parts with a comma between them
    return parts.join(", ");
  }

  async function putOnUtang(customer: CustomerWithBalance) {
    try {
      // The items are already sold (stock down, sales saved).
      // This only writes down who still has to pay for them.
      await addUtangEntry(db, customer.id, describeItems(), total, true); // from a sale
      setPickerOpen(false);
      Alert.alert(
        "Put on utang",
        `${formatPeso(total)} added to ${customer.name}'s utang.`
      );
      newCustomer();
    } catch (error) {
      Alert.alert("Couldn't save the utang", String(error));
    }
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
        <Text style={styles.total}>{formatPeso(total)}</Text>
      </View>

      <FlatList
        style={styles.list}
        // Newest on top: a reversed COPY (.reverse() alone would change `items`)
        data={[...items].reverse()}
        keyExtractor={(item) => item.saleId.toString()}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.itemName}>{item.name}</Text>
            <Text>{formatPeso(item.price)}</Text>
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
        <Pressable
          style={items.length === 0 ? styles.disabledButton : styles.utangButton}
          disabled={items.length === 0}
          onPress={openPicker}
        >
          <Text style={styles.buttonText}>Put on utang</Text>
        </Pressable>
        <Pressable style={styles.blueButton} onPress={newCustomer}>
          <Text style={styles.buttonText}>New customer</Text>
        </Pressable>
      </View>

      {/* Pick who takes these items on utang */}
      <Modal
        visible={pickerOpen}
        animationType="slide"
        onRequestClose={() => setPickerOpen(false)}
      >
        <View style={styles.picker}>
          <Text style={styles.pickerTitle}>
            Put {formatPeso(total)} on whose utang?
          </Text>
          <FlatList
            data={customers}
            keyExtractor={(customer) => customer.id.toString()}
            ListEmptyComponent={
              <Text style={styles.pickerEmpty}>
                No customers yet. Add them on the Utang screen first.
              </Text>
            }
            renderItem={({ item }) => (
              <Pressable style={styles.pickerRow} onPress={() => putOnUtang(item)}>
                <Text style={styles.pickerName}>{item.name}</Text>
                {item.balance > 0 ? (
                  <Text style={styles.pickerOwes}>owes {formatPeso(item.balance)}</Text>
                ) : null}
              </Pressable>
            )}
          />
          <Pressable style={styles.greyButton} onPress={() => setPickerOpen(false)}>
            <Text style={styles.buttonText}>Cancel</Text>
          </Pressable>
        </View>
      </Modal>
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
    backgroundColor: colors.black,
    // No alignItems here! "center" stops the camera from stretching,
    // so it ended up 0 pixels wide (black box). See vault bug note.
  },
  pausedBox: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  paused: {
    color: colors.white,
    fontSize: 32,
  },
  message: {
    fontSize: 16,
    textAlign: "center",
    padding: 12,
    color: colors.green,
    fontWeight: "bold",
  },
  errorMessage: {
    fontSize: 16,
    textAlign: "center",
    padding: 12,
    color: colors.red,
    fontWeight: "bold",
  },
  customer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.greyBg,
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
    borderBottomColor: colors.dividerLight,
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
    backgroundColor: colors.green,
    alignItems: "center",
  },
  blueButton: {
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: colors.blue,
    alignItems: "center",
  },
  greyButton: {
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: colors.textMuted,
    alignItems: "center",
  },
  disabledButton: {
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: colors.disabled,
    alignItems: "center",
  },
  utangButton: {
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: colors.purple,
    alignItems: "center",
  },
  picker: {
    flex: 1,
    padding: 16,
    paddingTop: 48,
    paddingBottom: 32,
  },
  pickerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 12,
  },
  pickerEmpty: {
    fontSize: 16,
    color: colors.textSoft,
    textAlign: "center",
    marginTop: 40,
  },
  pickerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  pickerName: {
    fontSize: 18,
  },
  pickerOwes: {
    fontSize: 14,
    color: colors.purple,
  },
  buttonText: {
    color: colors.white,
    fontWeight: "bold",
    fontSize: 16,
  },
});

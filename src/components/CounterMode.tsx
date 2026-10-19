import Ionicons from "@expo/vector-icons/Ionicons";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppLock } from "@/components/AppLock";
import BarcodeScanner from "@/components/BarcodeScanner";
import Button from "@/components/Button";
import Money from "@/components/Money";
import { usePinGate } from "@/components/PinGate";
import ProductPicker, { PickedItem } from "@/components/ProductPicker";
import {
  getActiveProductByBarcode,
  PAYMENT_METHODS,
  PaymentMethod,
  Product,
  sell,
  setSalesMethod,
  undoSale,
} from "@/db";
import { cardShadow, formatPeso, minTap, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// One line of the current customer's list
type CounterItem = {
  saleId: number;
  productId: number;
  name: string;
  price: number;
  quantity: number;
};

// How long the camera rests after each scan, so one item isn't sold twice
const PAUSE_MS = 2000;

// COUNTER MODE: the whole app is only this screen (see AppStack in _layout.tsx).
// For helpers: scan (or pick) → it's sold, the big total adds up, then
// "Next customer". No reports, tubo, utang or settings. Exit needs the PIN.
// Sales are saved the same way as Scan to sell (sell() in db.ts).
export default function CounterMode() {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const { exitCounterMode } = useAppLock();
  const { askPin, pinModal } = usePinGate();

  const [scanning, setScanning] = useState(true);
  const [message, setMessage] = useState(t("counter.scanHint"));
  const [messageIsError, setMessageIsError] = useState(false);
  const [items, setItems] = useState<CounterItem[]>([]);
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [pickerOpen, setPickerOpen] = useState(false);

  // After a pause, turn the camera back on (same as Scan to sell)
  useEffect(() => {
    if (scanning || pickerOpen) {
      return;
    }
    const timer = setTimeout(() => setScanning(true), PAUSE_MS);
    return () => clearTimeout(timer);
  }, [scanning, pickerOpen]);

  // Sell, and add a line to the list. Gives back false if there was no stock.
  async function sellAndAdd(product: Product, quantity: number, list: CounterItem[]): Promise<CounterItem[] | null> {
    const saleId = await sell(db, product, quantity);
    if (saleId === null) {
      return null;
    }
    const line: CounterItem = {
      saleId: saleId,
      productId: product.id,
      name: product.name,
      price: product.price,
      quantity: quantity,
    };
    return [...list, line];
  }

  async function handleScanned(code: string) {
    setScanning(false); // rest the camera (the effect turns it back on)
    try {
      const product = await getActiveProductByBarcode(db, code);
      if (product === null) {
        setMessage(t("counter.unknown"));
        setMessageIsError(true);
        return;
      }
      const newList = await sellAndAdd(product, 1, items);
      if (newList === null) {
        setMessage(t("counter.outOfStock", { name: product.name }));
        setMessageIsError(true);
        return;
      }
      setItems(newList);
      setMessage(t("counter.sold", { name: product.name }));
      setMessageIsError(false);
    } catch (error) {
      setMessage(t("counter.couldntSell", { error: String(error) }));
      setMessageIsError(true);
    }
  }

  // "Pick product" for things without a barcode
  async function handlePicked(picked: PickedItem[]) {
    setPickerOpen(false);
    let list = items;
    try {
      for (const item of picked) {
        const newList = await sellAndAdd(item.product, item.quantity, list);
        if (newList === null) {
          Alert.alert(t("counter.outOfStock", { name: item.product.name }));
        } else {
          list = newList;
        }
      }
      setItems(list);
    } catch (error) {
      Alert.alert(t("counter.couldntSell", { error: String(error) }));
    }
  }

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
        quantity: last.quantity,
      });
      setItems(items.slice(0, -1)); // a new list without the last line
      setMessage(t("counter.undone", { name: last.name }));
      setMessageIsError(false);
    } catch (error) {
      Alert.alert(String(error));
    }
  }

  // Save how they paid (if not cash), then start over
  async function handleNext() {
    try {
      if (items.length > 0 && method !== "cash") {
        await setSalesMethod(db, items.map((item) => item.saleId), method);
      }
      setItems([]);
      setMethod("cash");
      setMessage(t("counter.scanHint"));
      setMessageIsError(false);
    } catch (error) {
      Alert.alert(String(error));
    }
  }

  // Leaving Counter Mode needs the owner's PIN (or fingerprint)
  function handleExit() {
    askPin(() => {
      exitCounterMode().catch((error) => Alert.alert(String(error)));
    });
  }

  let total = 0;
  let pieces = 0;
  for (const item of items) {
    total = total + item.price * item.quantity;
    pieces = pieces + item.quantity;
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 12 }]}>
      {/* Top: title + Exit */}
      <View style={styles.topRow}>
        <Ionicons name="storefront-outline" size={font(22)} color={colors.green} />
        <Text style={styles.title}>{t("counter.title")}</Text>
        <Button
          title={t("counter.exit")}
          icon="lock-closed-outline"
          color="grey"
          outline
          size="small"
          accessibilityLabel={t("counter.exitLabel")}
          onPress={handleExit}
        />
      </View>

      {/* Camera (rests 2 seconds after each scan) */}
      <View style={styles.cameraArea}>
        {scanning && !pickerOpen ? (
          <BarcodeScanner onScanned={handleScanned} />
        ) : (
          <View style={styles.pausedBox}>
            <Ionicons
              name={messageIsError ? "close-circle" : "checkmark-circle"}
              size={64}
              color={messageIsError ? colors.red : colors.green}
            />
          </View>
        )}
      </View>
      <Text style={[styles.message, { color: messageIsError ? colors.red : colors.green }]} numberOfLines={2}>
        {message}
      </Text>

      {/* The big total */}
      <View style={styles.totalCard}>
        <View>
          <Text style={styles.totalLabel}>{t("counter.total")}</Text>
          <Text style={styles.count}>
            {pieces === 1 ? t("counter.itemsOne") : t("counter.itemsMany", { count: pieces })}
          </Text>
        </View>
        <Money value={total} size={38} color={colors.white} />
      </View>

      {/* This customer's list, newest on top */}
      <FlatList
        style={styles.list}
        data={[...items].reverse()}
        keyExtractor={(item) => item.saleId.toString()}
        ListEmptyComponent={<Text style={styles.empty}>{t("counter.empty")}</Text>}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.itemName} numberOfLines={1}>
              {item.quantity > 1 ? `${item.quantity} × ` : ""}
              {item.name}
            </Text>
            <Text style={styles.itemPrice}>{formatPeso(item.price * item.quantity)}</Text>
          </View>
        )}
      />

      <View style={styles.buttonRow}>
        <Button
          title={t("counter.pick")}
          icon="list-outline"
          color="blue"
          outline
          style={styles.flex1}
          onPress={() => setPickerOpen(true)}
        />
        <Button
          title={t("counter.undoLast")}
          icon="arrow-undo-outline"
          color="orange"
          outline
          disabled={items.length === 0}
          style={styles.flex1}
          onPress={handleUndo}
        />
      </View>

      {/* How they paid */}
      <Text style={styles.paidBy}>{t("counter.paidBy")}</Text>
      <View style={styles.methodRow}>
        {PAYMENT_METHODS.map((m) => (
          <Pressable
            key={m.method}
            style={[styles.methodChip, method === m.method ? styles.methodChipOn : null]}
            onPress={() => setMethod(m.method)}
            accessibilityRole="button"
            accessibilityState={{ selected: method === m.method }}
          >
            <Text style={[styles.methodText, method === m.method ? styles.methodTextOn : null]}>{m.label}</Text>
          </Pressable>
        ))}
      </View>

      <Button title={t("counter.next")} icon="checkmark-done" color="green" size="big" onPress={handleNext} />

      <ProductPicker
        visible={pickerOpen}
        title={t("counter.pickTitle")}
        confirmLabel={t("counter.pickConfirm")}
        onCancel={() => setPickerOpen(false)}
        onConfirm={handlePicked}
      />
      {pinModal}
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      paddingHorizontal: 16,
      backgroundColor: colors.background,
    },
    flex1: {
      flex: 1,
    },
    topRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginBottom: 8,
    },
    title: {
      flex: 1,
      fontSize: font(20),
      fontWeight: "bold",
      color: colors.text,
    },
    cameraArea: {
      height: 190,
      borderRadius: radius.large,
      overflow: "hidden",
      backgroundColor: colors.black,
    },
    pausedBox: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.card,
    },
    message: {
      fontSize: font(15),
      fontWeight: "bold",
      textAlign: "center",
      marginVertical: 8,
    },
    totalCard: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      padding: 16,
      borderRadius: radius.large,
      backgroundColor: colors.green,
      ...cardShadow,
    },
    totalLabel: {
      fontSize: font(16),
      fontWeight: "bold",
      color: colors.white,
    },
    count: {
      fontSize: font(14),
      color: colors.white,
      opacity: 0.9,
    },
    list: {
      flex: 1,
      marginVertical: 8,
    },
    empty: {
      fontSize: font(15),
      color: colors.textMuted,
      textAlign: "center",
      marginTop: 16,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      minHeight: minTap,
      paddingHorizontal: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      marginBottom: 6,
    },
    itemName: {
      flex: 1,
      fontSize: font(16),
      color: colors.text,
    },
    itemPrice: {
      fontSize: font(16),
      fontWeight: "bold",
      color: colors.text,
    },
    buttonRow: {
      flexDirection: "row",
      gap: 8,
    },
    paidBy: {
      fontSize: font(13),
      fontWeight: "bold",
      color: colors.textMuted,
      marginTop: 10,
      marginBottom: 4,
    },
    methodRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 10,
    },
    methodChip: {
      flex: 1,
      minHeight: minTap,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: radius.medium,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    methodChipOn: {
      backgroundColor: colors.green,
      borderColor: colors.green,
    },
    methodText: {
      fontSize: font(15),
      fontWeight: "bold",
      color: colors.textSoft,
    },
    methodTextOn: {
      color: colors.white,
    },
  });
}

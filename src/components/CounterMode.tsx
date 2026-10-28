import Ionicons from "@expo/vector-icons/Ionicons";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Gradient from "@/components/Gradient";
import { useAppLock } from "@/components/AppLock";
import BarcodeScanner from "@/components/BarcodeScanner";
import Button from "@/components/Button";
import ChangeCalculator from "@/components/ChangeCalculator";
import ReceiptModal, { ReceiptLine } from "@/components/ReceiptModal";
import { saleDone, scanError, scanOk } from "@/feedback";
import Sheet from "@/components/Sheet";
import Money from "@/components/Money";
import { usePinGate } from "@/components/PinGate";
import ProductPicker, { PickedItem } from "@/components/ProductPicker";
import { afterSale } from "@/celebrate";
import {
  getActiveProductByBarcode,
  getProductById,
  PAYMENT_METHODS,
  PaymentMethod,
  Product,
  saveReceipt,
  sell,
  undoSale,
} from "@/db";
import { cardShadow, formatPeso, minTap, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { sarryAlert } from "@/dialog";
import { deletePhotoFile, photoUri, takeProductPhoto } from "@/photos";
import { findSnapMatches, SNAP_SURE, snapNeedsDevBuild } from "@/snap";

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
  // The camera: 190 high, at most 26% of the screen (small phones keep the
  // total, the list and Next customer in view)
  const { height: screenHeight } = useWindowDimensions();
  const cameraHeight = Math.min(190, Math.round(screenHeight * 0.26));
  const { exitCounterMode } = useAppLock();
  const { askPin, pinModal } = usePinGate();

  const [scanning, setScanning] = useState(true);
  const [message, setMessage] = useState(t("counter.scanHint"));
  const [messageIsError, setMessageIsError] = useState(false);
  const [items, setItems] = useState<CounterItem[]>([]);
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [pickerOpen, setPickerOpen] = useState(false);
  // The change calculator sheet (cash only)
  const [sukliOpen, setSukliOpen] = useState(false);
  // The receipt shown after "Next customer": the saved receipt, its time,
  // and a COPY of the basket (the list itself is cleared for the next one)
  const [receiptId, setReceiptId] = useState<number | null>(null);
  const [receiptTime, setReceiptTime] = useState("");
  const [receiptLines, setReceiptLines] = useState<ReceiptLine[]>([]);
  const [receiptTotal, setReceiptTotal] = useState(0);
  const [receiptMethod, setReceiptMethod] = useState<PaymentMethod>("cash");
  // Which camera (kept here, because the scanner is made again after each scan)
  const [facing, setFacing] = useState<"back" | "front">("back");
  // The last product sold, for "Again +1" (many of the same item: no rescanning)
  const [lastProduct, setLastProduct] = useState<Product | null>(null);
  // Snap to identify: the scanner's camera pauses from the Snap tap until
  // the sheet closes (two cameras at once don't work). snapMatches = the
  // best 3 products in the sheet (null = closed).
  const [snapPaused, setSnapPaused] = useState(false);
  const [snapMatches, setSnapMatches] = useState<{ product: Product; score: number }[] | null>(null);
  const [snapSure, setSnapSure] = useState(true);

  // After a pause, turn the camera back on (same as Scan to sell)
  useEffect(() => {
    if (scanning || pickerOpen || snapPaused) {
      return;
    }
    const timer = setTimeout(() => setScanning(true), PAUSE_MS);
    return () => clearTimeout(timer);
  }, [scanning, pickerOpen, snapPaused]);

  // Sell, and add a line to the list. Gives back false if there was no stock.
  async function sellAndAdd(product: Product, quantity: number, list: CounterItem[]): Promise<CounterItem[] | null> {
    const saleId = await sell(db, product, quantity);
    if (saleId === null) {
      return null;
    }
    afterSale(db); // Sarry: first sale / milestone / goal? (no await)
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
        scanError();
        setMessage(t("counter.unknown"));
        setMessageIsError(true);
        return;
      }
      const newList = await sellAndAdd(product, 1, items);
      if (newList === null) {
        scanError();
        setMessage(t("counter.outOfStock", { name: product.name }));
        setMessageIsError(true);
        return;
      }
      setItems(newList);
      scanOk();
      setLastProduct(product);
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
          sarryAlert(t("counter.outOfStock", { name: item.product.name }));
        } else {
          list = newList;
        }
      }
      setItems(list);
    } catch (error) {
      sarryAlert(t("counter.couldntSell", { error: String(error) }));
    }
  }

  // Snap: photo → the 3 most alike products in a sheet (the photo isn't kept)
  async function handleSnap() {
    setSnapPaused(true);
    setScanning(false);
    let file: string | null = null;
    let sheetOpened = false;
    try {
      file = await takeProductPhoto();
      if (file !== null) {
        setMessage(t("counter.snapLooking"));
        setMessageIsError(false);
        const matches = await findSnapMatches(db, photoUri(file));
        const top: { product: Product; score: number }[] = [];
        for (const match of matches.slice(0, 3)) {
          const product = await getProductById(db, match.productId);
          if (product !== null) {
            top.push({ product: product, score: match.score });
          }
        }
        if (top.length === 0) {
          setMessage(t("counter.snapNoPhotos"));
          setMessageIsError(true);
        } else {
          setSnapSure(top[0].score >= SNAP_SURE);
          setSnapMatches(top);
          sheetOpened = true;
        }
      }
    } catch (error) {
      setMessage(t("counter.couldntSell", { error: String(error) }));
      setMessageIsError(true);
    }
    if (file !== null) {
      deletePhotoFile(file);
    }
    if (!sheetOpened) {
      setSnapPaused(false); // cancelled, nothing found or failed: scanner back on
    }
  }

  function closeSnap() {
    setSnapMatches(null);
    setSnapPaused(false);
  }

  // A product chosen in the Snap sheet: sell 1 and add it to the list
  async function handleSnapPicked(product: Product) {
    closeSnap();
    try {
      const newList = await sellAndAdd(product, 1, items);
      if (newList === null) {
        setMessage(t("counter.outOfStock", { name: product.name }));
        setMessageIsError(true);
        return;
      }
      setItems(newList);
      scanOk();
      setLastProduct(product);
      setMessage(t("counter.sold", { name: product.name }));
      setMessageIsError(false);
    } catch (error) {
      setMessage(t("counter.couldntSell", { error: String(error) }));
      setMessageIsError(true);
    }
  }

  // Sell one more of the last product, without scanning it again
  async function handleAgain() {
    if (lastProduct === null) {
      return;
    }
    try {
      const newList = await sellAndAdd(lastProduct, 1, items);
      if (newList === null) {
        setMessage(t("counter.outOfStock", { name: lastProduct.name }));
        setMessageIsError(true);
        return;
      }
      setItems(newList);
      setMessage(t("counter.sold", { name: lastProduct.name }));
      setMessageIsError(false);
    } catch (error) {
      setMessage(t("counter.couldntSell", { error: String(error) }));
      setMessageIsError(true);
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
      sarryAlert(String(error));
    }
  }

  // Save this customer's basket as a receipt (with how they paid), then start over
  // Save this basket as a receipt and SHOW it; the counter starts over
  // when the receipt's "Next customer" is tapped (startOver)
  async function handleNext() {
    if (items.length === 0) {
      startOver();
      return;
    }
    try {
      const id = await saveReceipt(db, items.map((item) => item.saleId), method);
      // Same name twice → one line with the counts added up
      const lines: ReceiptLine[] = [];
      for (const item of items) {
        const existing = lines.find((line) => line.name === item.name);
        if (existing !== undefined) {
          existing.count = existing.count + item.quantity;
        } else {
          lines.push({ name: item.name, count: item.quantity, price: item.price });
        }
      }
      setReceiptLines(lines);
      setReceiptTotal(total);
      setReceiptMethod(method);
      setReceiptTime(new Date().toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" }));
      setReceiptId(id);
      saleDone();
    } catch (error) {
      sarryAlert(String(error));
    }
  }

  // The receipt's "Next customer": close it and clear the counter
  function startOver() {
    setReceiptId(null);
    setItems([]);
    setLastProduct(null);
    setMethod("cash");
    setMessage(t("counter.scanHint"));
    setMessageIsError(false);
  }

  // Leaving Counter Mode ALWAYS needs the owner's PIN (or fingerprint),
  // even if it was entered a minute ago: a helper has the phone
  function handleExit() {
    askPin(
      () => {
        exitCounterMode().catch((error) => sarryAlert(String(error)));
      },
      { always: true }
    );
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
      <View style={[styles.cameraArea, { height: cameraHeight }]}>
        {scanning && !pickerOpen && !snapPaused ? (
          <BarcodeScanner
            onScanned={handleScanned}
            facing={facing}
            onFlip={() => setFacing(facing === "back" ? "front" : "back")}
          />
        ) : (
          // Resting 2 seconds after a scan. Tap to scan the next one right away.
          <Pressable
            style={styles.pausedBox}
            onPress={() => setScanning(true)}
            accessibilityRole="button"
            accessibilityLabel={t("counter.scanNow")}
          >
            <Ionicons
              name={messageIsError ? "close-circle" : "checkmark-circle"}
              size={56}
              color={messageIsError ? colors.red : colors.green}
            />
            <Text style={styles.scanNow}>{t("counter.scanNow")}</Text>
          </Pressable>
        )}
      </View>
      <Text style={[styles.message, { color: messageIsError ? colors.red : colors.green }]} numberOfLines={2}>
        {message}
      </Text>

      {/* The big total */}
      <Gradient tone="green" style={styles.totalCard}>
        <View>
          <Text style={styles.totalLabel}>{t("counter.total")}</Text>
          <Text style={styles.count}>
            {pieces === 1 ? t("counter.itemsOne") : t("counter.itemsMany", { count: pieces })}
          </Text>
          {/* Cash: how much change to give back */}
          {method === "cash" && total > 0 ? (
            <Pressable
              style={styles.sukliPill}
              onPress={() => setSukliOpen(true)}
              hitSlop={8}
              accessibilityRole="button"
            >
              <Text style={styles.sukliText}>{t("counter.sukli")}</Text>
            </Pressable>
          ) : null}
        </View>
        <Money value={total} size={38} color={colors.white} />
      </Gradient>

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
          icon="list"
          color="blue"
          outline
          size="small"
          style={styles.flex1}
          onPress={() => setPickerOpen(true)}
        />
        {snapNeedsDevBuild() ? null : (
          <Button
            title={t("counter.snap")}
            icon="camera"
            color="blue"
            outline
            size="small"
            style={styles.flex1}
            onPress={handleSnap}
          />
        )}
        <Button
          title={t("counter.again")}
          icon="add-circle"
          color="green"
          outline
          size="small"
          disabled={lastProduct === null}
          accessibilityLabel={
            lastProduct !== null ? t("counter.againLabel", { name: lastProduct.name }) : t("counter.again")
          }
          style={styles.flex1}
          onPress={handleAgain}
        />
        <Button
          title={t("counter.undoLast")}
          icon="arrow-undo"
          color="orange"
          outline
          size="small"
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

      {/* Snap: tap the right product to sell 1 */}
      <Sheet
        visible={snapMatches !== null}
        title={snapSure ? t("counter.snapTitle") : t("counter.snapNotSure")}
        onClose={closeSnap}
      >
        {snapMatches !== null
          ? snapMatches.map((match) => (
              <Button
                key={match.product.id}
                title={`${match.product.name} · ${formatPeso(match.product.price)}`}
                color="green"
                outline
                style={styles.snapChoice}
                onPress={() => handleSnapPicked(match.product)}
              />
            ))
          : null}
        <Button title={t("counter.snapNone")} color="grey" outline onPress={closeSnap} />
      </Sheet>

      <ProductPicker
        visible={pickerOpen}
        title={t("counter.pickTitle")}
        confirmLabel={t("counter.pickConfirm")}
        onCancel={() => setPickerOpen(false)}
        onConfirm={handlePicked}
      />
      <Sheet visible={sukliOpen} title={t("counter.sukliTitle")} onClose={() => setSukliOpen(false)}>
        <ChangeCalculator total={total} />
        <Button
          title={t("counter.next")}
          icon="checkmark-done"
          color="green"
          size="big"
          style={styles.sukliNext}
          onPress={() => {
            setSukliOpen(false);
            handleNext();
          }}
        />
      </Sheet>
      {/* The receipt after Next customer (the same one Scan to sell shows) */}
      <ReceiptModal
        visible={receiptId !== null}
        receiptId={receiptId}
        time={receiptTime}
        lines={receiptLines}
        total={receiptTotal}
        startMethod={receiptMethod}
        doneLabel={t("counter.next")}
        note={t("receipt.savedWhere")}
        onDone={startOver}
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
      gap: 6,
      backgroundColor: colors.card,
    },
    scanNow: {
      fontSize: font(14),
      fontWeight: "600",
      color: colors.blue,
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
      ...cardShadow,
    },
    totalLabel: {
      fontSize: font(16),
      fontWeight: "bold",
      color: colors.white,
    },
    sukliPill: {
      alignSelf: "flex-start",
      marginTop: 6,
      paddingVertical: 4,
      paddingHorizontal: 12,
      borderRadius: 999,
      backgroundColor: "rgba(255, 255, 255, 0.22)",
    },
    sukliText: {
      fontSize: font(13),
      fontWeight: "bold",
      color: colors.white,
    },
    sukliNext: {
      marginTop: 16,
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
    snapChoice: {
      marginBottom: 8,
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

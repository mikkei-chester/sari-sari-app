import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import SarryIcon from "@/components/SarryIcon";
import Gradient from "@/components/Gradient";
import { useAppLock } from "@/components/AppLock";
import BarcodeScanner from "@/components/BarcodeScanner";
import ShimmerText from "@/components/motion/loaders/ShimmerText";
import SnapBusy from "@/components/SnapBusy";
import SnapModeSheet from "@/components/SnapModeSheet";
import Button from "@/components/Button";
import CheckDraw from "@/components/CheckDraw";
import Icon from "@/components/Icon";
import RollText from "@/components/RollText";
import Shake from "@/components/Shake";
import ChangeCalculator from "@/components/ChangeCalculator";
import ReceiptModal, { ReceiptLine } from "@/components/ReceiptModal";
import { saleDone, scanError, scanOk } from "@/feedback";
import Sheet from "@/components/Sheet";
import Money from "@/components/Money";
import { usePinGate } from "@/components/PinGate";
import ProductPicker, { PickedItem } from "@/components/ProductPicker";
import { afterSale } from "@/celebrate";
import {
  countStock,
  getActiveProductByBarcode,
  getNothingPhotos,
  getProductById,
  getSetting,
  PAYMENT_METHODS,
  PaymentMethod,
  Product,
  saveReceipt,
  sell,
  setReceiptCashGiven,
  undoSale,
} from "@/db";
import { cardShadow, fonts, formatPeso, minTap, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { sarryAlert, sarryError } from "@/dialog";
import { askPrice, hasNoPrice } from "@/askPrice";
import SnapChoices from "@/components/SnapChoices";
import TeachSnapCard from "@/components/TeachSnapCard";
import { useTeachSnap } from "@/useTeachSnap";
import SoldMark from "@/components/SoldMark";
import Hop from "@/components/Hop";
import {
  embedLiveFrame,
  findTopForLook,
  findTopSnapProducts,
  frameInfo,
  HandsFreeLook,
  HandsFreeSnap,
  forgetLearnedPhoto,
  learnFromSnap,
  recordSnapPick,
  snapKnows,
  snapWasWrong,
  timesNote,
  LiveFrame,
  prepareSnap,
  scoresNote,
  SnapResult,
  snapNeedsDevBuild,
  MIN_NOTHING_PHOTOS,
} from "@/snap";
// The live camera, if this build has it (null = the older BarcodeScanner)
import { LiveScanner } from "@/liveCamera";
import { useOpenBasket } from "@/openBasket";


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
  const [message, setMessage] = useState(snapNeedsDevBuild() ? t("counter.scanHint") : t("counter.scanOrSnap"));
  const [messageIsError, setMessageIsError] = useState(false);
  const [items, setItems] = useState<CounterItem[]>([]);
  // The app was killed with items on the list: they come back (src/openBasket.ts)
  useOpenBasket(db, "open_basket_counter", items, (unfinished) => {
    setItems(unfinished);
    let pieces = 0;
    let sum = 0;
    for (const item of unfinished) {
      pieces = pieces + item.quantity;
      sum = sum + item.price * item.quantity;
    }
    sarryAlert(t("scanSell.unfinishedTitle"), t("scanSell.unfinishedMessage", { count: pieces, total: formatPeso(sum) }));
  });
  // What the resting camera shows as just sold (null = nothing just sold)
  const [soldMark, setSoldMark] = useState<Product | null>(null);
  // The app says 0 left: offer to fix the stock and sell. null = none.
  const [outProduct, setOutProduct] = useState<Product | null>(null);
  // True while saving, so a double tap saves only once. A ref, not state: it
  // changes at once, without waiting for a redraw.
  const savingRef = useRef(false);
  // Counts barcodes, so a hands-free answer that started before one is thrown
  // away instead of selling the same item twice
  const barcodeCountRef = useRef(0);
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [pickerOpen, setPickerOpen] = useState(false);
  // The change calculator sheet (cash only)
  const [sukliOpen, setSukliOpen] = useState(false);
  // The cash typed in the Sukli sheet. The receipt doesn't exist yet, so it waits
  // here (null = nothing entered) until Next customer saves the receipt.
  const [sukliGiven, setSukliGiven] = useState<number | null>(null);
  // The cash amount the receipt was saved with, so the receipt screen shows it too
  const [receiptCashGiven, setReceiptCashGivenState] = useState<number | null>(null);
  // The receipt shown after "Next customer": the saved receipt, its time,
  // and a COPY of the basket (the list itself is cleared for the next one)
  const [receiptId, setReceiptId] = useState<number | null>(null);
  const [receiptTime, setReceiptTime] = useState("");
  const [receiptLines, setReceiptLines] = useState<ReceiptLine[]>([]);
  const [receiptTotal, setReceiptTotal] = useState(0);
  const [receiptMethod, setReceiptMethod] = useState<PaymentMethod>("cash");
  // The last product sold, for "Again +1" (many of the same item: no rescanning)
  const [lastProduct, setLastProduct] = useState<Product | null>(null);
  // Snap (the shutter on the camera): the camera stays off from the Snap
  // until the sheet closes. snapResult = the best 3 products (null = closed).
  const [snapPaused, setSnapPaused] = useState(false);
  const [snapResult, setSnapResult] = useState<SnapResult | null>(null);
  // Settings → "Snap sells by itself when sure" (on unless turned off)
  const [snapAuto, setSnapAuto] = useState(true);
  // Settings → "Hands-free Snap" (on unless turned off), and its watcher
  const [handsFree, setHandsFree] = useState(false);
  const [snapModeOpen, setSnapModeOpen] = useState(false); // the Snap switches (tap the message pill)
  const [nothingCount, setNothingCount] = useState(0); // "Not an item" photos (Snap asks first with fewer than MIN_NOTHING_PHOTOS)
  const [snapLooking, setSnapLooking] = useState(false); // a Snap is being read (shimmer + hourglass)
  // Show the Snap details (scores, light, speed) under the camera? (testing)
  const [showDetails, setShowDetails] = useState(false);
  const showDetailsRef = useRef(false);
  const handsFreeRef = useRef(new HandsFreeSnap());
  // A tap on Snap is being checked / how many taps so far (so a hands-free
  // answer that started before the tap is thrown away, not added twice)
  const tapRunningRef = useRef(false);
  const tapCountRef = useRef(0);
  // The sale hands-free Snap made last (its id), so Undo can tell it "wrong"
  const handsFreeSaleRef = useRef<number | null>(null);
  // The last sale Snap learned from (a tapped Snap choice): its sale id and
  // the learned photo's id (a Promise: learning finishes in the background).
  // Undo on that sale = it was the wrong item, so Snap forgets that photo.
  const learnedSaleRef = useRef<{ saleId: number; photoId: Promise<number | null> } | null>(null);
  // The last sale Snap made or helped make (tile, tap, hands-free): Undo on
  // it = Snap was wrong about that product, so it asks again (snapWasWrong)
  const snapSaleRef = useRef<{ saleId: number; productId: number } | null>(null);
  // "Teach Snap this is Egg?", after Snap was wrong (src/useTeachSnap.ts)
  const teachSnap = useTeachSnap(items.length > 0 ? items[items.length - 1].saleId : null, (text, isError) => {
    setMessage(text);
    setMessageIsError(isError);
  });

  // Sarry Dev only: what hands-free Snap saw last (to tune its numbers)
  const [snapReadout, setSnapReadout] = useState("");

  // When Counter Mode starts: get Snap ready (model + numbers in memory) so
  // the first snap is quick, and read the auto-sell choice. No await.
  useEffect(() => {
    if (snapNeedsDevBuild()) {
      return;
    }
    prepareSnap(db).catch(() => {});
    // "Snap sells items it knows": ON unless turned off (since 2026-10-29,
    // 810589d: only items with 3 right picks in a row sell by themselves).
    // Since 2026-11-05 it also needs "Not an item" photos (snap.ts resultFor).
    getSetting(db, "snap_sells_itself")
      .then((saved) => setSnapAuto(saved !== "0"))
      .catch((error) => console.log("Couldn't load the Snap choice:", error));
    getSetting(db, "snap_hands_free")
      .then((saved) => setHandsFree(saved !== "0"))
      .catch((error) => console.log("Couldn't load the Snap choice:", error));
    getNothingPhotos(db)
      .then((photos) => setNothingCount(photos.length))
      .catch((error) => console.log("Couldn't count the Not an item photos:", error));
    // Snap details under the camera: Sarry Dev only, and only when turned on
    // (Settings → Scanning). A ref too: the frame code reads it many times a second.
    getSetting(db, "snap_details")
      .then((saved) => {
        const on = __DEV__ && saved === "1";
        showDetailsRef.current = on;
        setShowDetails(on);
      })
      .catch((error) => console.log("Couldn't load the Snap choice:", error));
  }, []);

  // Hands-free Snap: the camera took a picture by itself. A clear match is
  // added right away (Undo is there); a close one shows the 3 choices.
  async function handleAutoPicture(uri: string, size: { width: number; height: number }) {
    if (snapResult !== null || snapPaused) {
      return;
    }
    try {
      await applyHandsFreeLook(await handsFreeRef.current.look(db, uri, size));
    } catch (error) {
      console.log("Couldn't check the hands-free picture:", error);
    }
  }

  // What hands-free Snap decided (from a photo or a live frame)
  // `frameNote` (Sarry Dev): what the live frame looked like (frameInfo)
  async function applyHandsFreeLook(look: HandsFreeLook, frameNote = "") {
    if (showDetailsRef.current) {
      setSnapReadout(frameNote === "" ? look.note : frameNote + " · " + look.note);
    }
    if (look.kind === "nothing") {
      return;
    }
    setScanning(false); // rest the camera, like after a barcode
    // Ask mode: even a clear match only shows the 3 choices (you tap it),
    // unless Snap has earned this item (snapKnows)
    const top = look.result.choices[0].product;
    if (look.kind === "choose" || !snapAuto || !snapKnows(top.id)) {
      setSnapPaused(true);
      setSnapResult(look.result);
    } else {
      const saleId = await sellSnapped(top);
      handsFreeSaleRef.current = saleId;
      if (saleId !== null) {
        snapSaleRef.current = { saleId: saleId, productId: top.id };
      }
    }
  }

  // The live camera sent a frame: hands-free (a few per second), or right
  // after the Snap pill was tapped (manual)
  async function handleLiveFrame(frame: LiveFrame) {
    if (snapResult !== null || snapPaused || !scanning || pickerOpen) {
      return;
    }
    if (frame.manual) {
      // Refs, not state: the hands-free check below reads them while it runs
      tapCountRef.current = tapCountRef.current + 1;
      tapRunningRef.current = true;
      setSnapPaused(true);
      setSnapLooking(true);
      setMessage(t("snapResults.looking"));
      setMessageIsError(false);
      const startedAt = Date.now();
      let opened = false;
      try {
        const look = await embedLiveFrame(frame);
        const result = await findTopForLook(db, look);
        if (showDetailsRef.current) {
          setSnapReadout(`tap: ${Date.now() - startedAt} ms (${timesNote()}) · ${frameInfo(look)} · ${scoresNote(result)}`);
        }
        opened = await showSnapResult(result);
      } catch (error) {
        setMessage(t("counter.couldntSell", { error: String(error) }));
        setMessageIsError(true);
      }
      tapRunningRef.current = false;
      setSnapLooking(false);
      if (!opened) {
        setSnapPaused(false); // nothing to choose: the camera comes back
      }
      return;
    }
    if (handsFree && !tapRunningRef.current) {
      const tapsBefore = tapCountRef.current;
      const barcodesBefore = barcodeCountRef.current;
      // The cheap "still?" check first; the model only runs on a still box
      const checked = await handsFreeRef.current.lookAtFrame(db, frame);
      // Snap was tapped or a barcode read meanwhile: that decides, not this older frame
      if (tapCountRef.current !== tapsBefore || barcodeCountRef.current !== barcodesBefore) {
        return;
      }
      await applyHandsFreeLook(checked.look, checked.info);
    }
  }

  // After a Snap: no photos yet / add a clear one (auto-sell) / 3 choices.
  // Gives back true if the 3 choices are showing.
  async function showSnapResult(result: SnapResult): Promise<boolean> {
    if (result.choices.length === 0) {
      setMessage(t("snapResults.noPhotos"));
      setMessageIsError(true);
      return false;
    }
    if (snapAuto && result.tapWinner && snapKnows(result.choices[0].product.id)) {
      // Sure + Snap knows this item: add it right away, like a barcode
      // (Undo is right there). Not learned from: nobody confirmed it.
      setScanning(false);
      const product = result.choices[0].product;
      const saleId = await sellSnapped(product);
      if (saleId !== null) {
        snapSaleRef.current = { saleId: saleId, productId: product.id };
      }
      return false;
    }
    setScanning(false);
    setSnapResult(result);
    return true;
  }

  // After a pause, turn the camera back on (same as Scan to sell)
  useEffect(() => {
    if (scanning || pickerOpen || snapPaused || outProduct !== null) {
      return;
    }
    const timer = setTimeout(() => setScanning(true), PAUSE_MS);
    return () => clearTimeout(timer);
  }, [scanning, pickerOpen, snapPaused, outProduct]);

  // Sell, and add a line to the list. Gives back the new line, or null if
  // there was no stock. (current) => ... uses the newest list, even if another
  // sale finished just before this one and the screen hasn't redrawn yet.
  async function sellAndAdd(chosen: Product, quantity: number): Promise<CounterItem | null> {
    // "Price later" product: ask the price first, never sell for ₱0
    let product = chosen;
    if (hasNoPrice(product)) {
      const ready = await askPrice(product);
      if (ready === null) {
        return null;
      }
      product = ready;
    }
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
    setItems((current) => [...current, line]);
    setSoldMark(product);
    return line;
  }

  // The app says 0 left: say so, and offer to fix the stock and sell
  function sayOutOfStock(product: Product) {
    scanError();
    setScanning(false); // waits for "Sell it" or Skip
    setOutProduct(product);
    setMessage(t("counter.outOfStock", { name: product.name }));
    setMessageIsError(true);
  }

  // The app said 0 left, but the item is right here: the shelf count was off.
  // Save that as a shelf count (so it shows in the records), then sell it.
  async function fixStockAndSell() {
    if (outProduct === null || savingRef.current) {
      return;
    }
    savingRef.current = true;
    const product = outProduct;
    setOutProduct(null);
    try {
      const fresh = await getProductById(db, product.id);
      if (fresh !== null) {
        const newStock = fresh.stock + 1;
        await countStock(db, fresh.id, newStock);
        const line = await sellAndAdd({ ...fresh, stock: newStock }, 1);
        if (line !== null) {
          scanOk();
          setLastProduct(fresh);
          setMessage(t("counter.sold", { name: fresh.name }));
          setMessageIsError(false);
        }
      }
    } catch (error) {
      setMessage(t("counter.couldntSell", { error: String(error) }));
      setMessageIsError(true);
    }
    savingRef.current = false;
  }

  function skipOutProduct() {
    setOutProduct(null); // the effect turns the camera back on after the pause
    showScanHint();
  }

  // The message pill's normal words
  function showScanHint() {
    setMessage(snapNeedsDevBuild() ? t("counter.scanHint") : t("counter.scanOrSnap"));
    setMessageIsError(false);
  }

  async function handleScanned(code: string) {
    barcodeCountRef.current = barcodeCountRef.current + 1;
    setScanning(false); // rest the camera (the effect turns it back on)
    try {
      const product = await getActiveProductByBarcode(db, code);
      if (product === null) {
        scanError();
        setMessage(t("counter.unknown"));
        setMessageIsError(true);
        return;
      }
      const line = await sellAndAdd(product, 1);
      if (line === null) {
        sayOutOfStock(product);
        return;
      }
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
    try {
      for (const item of picked) {
        const line = await sellAndAdd(item.product, item.quantity);
        if (line === null) {
          sarryAlert(t("counter.outOfStock", { name: item.product.name }));
        } else {
          setLastProduct(item.product);
          if (picked.length === 1) {
            teachSnap.offerMissed(item.product, line.saleId);
          }
        }
      }
    } catch (error) {
      sarryAlert(t("counter.couldntSell", { error: String(error) }));
    }
  }

  // Snap: the camera took a picture of an item with no barcode
  async function handleSnap(uri: string, size: { width: number; height: number }) {
    setSnapPaused(true);
    setSnapLooking(true);
    setScanning(false);
    setMessage(t("snapResults.looking"));
    setMessageIsError(false);
    let sheetOpened = false;
    try {
      sheetOpened = await showSnapResult(await findTopSnapProducts(db, uri, size));
    } catch (error) {
      setMessage(t("counter.couldntSell", { error: String(error) }));
      setMessageIsError(true);
    }
    setSnapLooking(false);
    if (!sheetOpened) {
      setSnapPaused(false); // nothing to choose: the camera comes back
    }
  }

  function closeSnap() {
    setSnapResult(null);
    setSnapPaused(false);
  }

  // "None of these": if Snap was sure, its number 1 was wrong
  function handleSnapNone() {
    if (snapResult !== null && snapResult.sure && snapResult.choices.length > 0) {
      snapWasWrong(db, snapResult.choices[0].product.id);
    }
    if (snapResult !== null) {
      teachSnap.rememberMissed(snapResult); // the next Pick may be this item
    }
    closeSnap();
    // Nothing was sold, so no ✓ rest: back to scanning, with the normal hint
    showScanHint();
    setScanning(true);
  }

  // A product tapped in the Snap choices: Snap learns from this snap (no
  // await), then sell 1 and add it to the list
  async function handleSnapPicked(product: Product) {
    let learning: Promise<number | null> | null = null;
    // Guess 2 or 3 was the right one: after the sale we ask to teach Snap
    const result = snapResult;
    const corrected = result !== null && result.choices[0].product.id !== product.id;
    if (snapResult !== null) {
      if (!corrected) {
        learning = learnFromSnap(db, product.id, snapResult);
      }
      recordSnapPick(db, snapResult, product.id);
    }
    closeSnap();
    const saleId = await sellSnapped(product);
    if (saleId !== null && learning !== null) {
      learnedSaleRef.current = { saleId: saleId, photoId: learning };
    }
    if (saleId !== null) {
      snapSaleRef.current = { saleId: saleId, productId: product.id };
    }
    if (saleId !== null && corrected && result !== null) {
      teachSnap.offerCorrection(product, saleId, result);
    }
  }

  // Sell 1 of a snapped product and add it to the list
  // Gives back the new sale's id (null = not sold)
  async function sellSnapped(product: Product): Promise<number | null> {
    try {
      const line = await sellAndAdd(product, 1);
      if (line === null) {
        sayOutOfStock(product);
        return null;
      }
      scanOk();
      setLastProduct(product);
      setMessage(t("counter.sold", { name: product.name }));
      setMessageIsError(false);
      return line.saleId;
    } catch (error) {
      setMessage(t("counter.couldntSell", { error: String(error) }));
      setMessageIsError(true);
      return null;
    }
  }

  // Sell one more of the last product, without scanning it again
  async function handleAgain() {
    if (lastProduct === null) {
      return;
    }
    try {
      const line = await sellAndAdd(lastProduct, 1);
      if (line === null) {
        sayOutOfStock(lastProduct);
        return;
      }
      setMessage(t("counter.sold", { name: lastProduct.name }));
      setMessageIsError(false);
    } catch (error) {
      setMessage(t("counter.couldntSell", { error: String(error) }));
      setMessageIsError(true);
    }
  }

  async function handleUndo() {
    if (items.length > 0) {
      await removeItem(items[items.length - 1]);
    }
  }

  // The × on a row: takes back the newest of that item, whatever came after it
  async function removeByName(name: string) {
    for (let i = items.length - 1; i >= 0; i--) {
      if (items[i].name === name) {
        await removeItem(items[i]);
        return;
      }
    }
  }

  // Take one line off the list: stock back, sale gone
  async function removeItem(last: CounterItem) {
    if (savingRef.current) {
      return;
    }
    savingRef.current = true;
    setSoldMark(null); // it's not sold any more: no ✓ on the camera
    try {
      await undoSale(db, {
        id: last.saleId,
        productId: last.productId,
        productName: last.name,
        quantity: last.quantity,
      });
      setItems((current) => current.filter((item) => item.saleId !== last.saleId)); // a new list without that line
      if (last.saleId === handsFreeSaleRef.current) {
        // Hands-free got it wrong: that view now counts as "nothing here"
        handsFreeRef.current.wasWrong();
        handsFreeSaleRef.current = null;
      }
      if (snapSaleRef.current !== null && last.saleId === snapSaleRef.current.saleId) {
        snapWasWrong(db, snapSaleRef.current.productId);
        snapSaleRef.current = null;
      }
      if (learnedSaleRef.current !== null && last.saleId === learnedSaleRef.current.saleId) {
        const learning = learnedSaleRef.current.photoId;
        learnedSaleRef.current = null;
        learning.then((photoId) => {
          if (photoId !== null) {
            forgetLearnedPhoto(db, photoId);
          }
        });
      }
      teachSnap.forgetSale(last.saleId);
      setMessage(t("counter.undone", { name: last.name }));
      setMessageIsError(false);
    } catch (error) {
      sarryError(error);
    }
    savingRef.current = false;
  }

  // Save the cash from the Sukli sheet on a receipt that is already saved.
  // Only for Cash, and only if it covers the total (the cart may have grown
  // after it was typed). Returns the amount saved, or null if none was saved.
  // A failure here must not lose the receipt, so it has its own try/catch.
  async function saveSukliCash(receiptId: number): Promise<number | null> {
    if (method !== "cash" || sukliGiven === null || sukliGiven < total) {
      return null;
    }
    try {
      await setReceiptCashGiven(db, receiptId, sukliGiven);
      return sukliGiven;
    } catch (cashError) {
      sarryAlert(t("receipt.couldntSaveCash"), String(cashError));
      return null;
    }
  }

  // Save this basket as a receipt and SHOW it; the counter starts over
  // when the receipt's "Next customer" is tapped (startOver)
  async function handleNext() {
    if (savingRef.current) {
      return; // a double tap saves one receipt
    }
    if (items.length === 0) {
      startOver();
      return;
    }
    savingRef.current = true;
    try {
      // 1) Save the receipt FIRST. `await` waits for the database, and only then
      //    do we have the receipt's id (id is the number of the new receipt).
      const id = await saveReceipt(db, items.map((item) => item.saleId), method);

      // 2) With the id, save the cash from the Sukli sheet. Only for Cash, and only
      //    if it covers the total (the cart may have grown after it was typed).
      //    Otherwise null = no cash saved. A failure here must not lose the
      //    receipt (already saved), so it has its own try/catch.
      const cashToSave = await saveSukliCash(id);
      setReceiptCashGivenState(cashToSave);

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
      sarryError(error);
    }
    savingRef.current = false;
  }

  // The receipt's "Next customer": close it and clear the counter
  function startOver() {
    setReceiptId(null);
    setSukliGiven(null);
    setReceiptCashGivenState(null);
    setItems([]);
    setLastProduct(null);
    setMethod("cash");
    setOutProduct(null);
    setSoldMark(null);
    showScanHint();
  }

  // Leaving Counter Mode ALWAYS needs the owner's PIN (or fingerprint),
  // even if it was entered a minute ago: a helper has the phone.
  // PIN first, so only the owner can choose "Don't sell" (undo sales).
  function handleExit() {
    askPin(
      () => {
        if (items.length === 0) {
          leaveCounter();
          return;
        }
        // The list has items that are already sold (stock went down) but
        // not on a receipt yet: ask, like Scan to sell does
        let methodLabel = "Cash";
        for (const m of PAYMENT_METHODS) {
          if (m.method === method) {
            methodLabel = m.label;
          }
        }
        sarryAlert(t("leaveSale.title"), t("leaveSale.message", { count: pieces, total: formatPeso(total) }), [
          { text: t("leaveSale.stay"), style: "cancel" },
          { text: t("leaveSale.dontSell"), style: "destructive", onPress: () => undoAllAndLeave() },
          { text: t("leaveSale.soldAs", { method: methodLabel }), onPress: () => saveAndLeave() },
        ]);
      },
      { always: true }
    );
  }

  function leaveCounter() {
    exitCounterMode().catch((error) => sarryError(error));
  }

  // "Don't sell": undo every line (stock back, cash back), then leave.
  // await inside the for loop = one undo at a time; if one fails we stop
  // and stay, so nothing is left half done without the owner knowing.
  async function undoAllAndLeave() {
    try {
      for (const item of items) {
        await undoSale(db, {
          id: item.saleId,
          productId: item.productId,
          productName: item.name,
          quantity: item.quantity,
        });
      }
    } catch (error) {
      sarryAlert(t("scanSell.couldntUndo"), String(error));
      return;
    }
    setItems([]);
    leaveCounter();
  }

  // "Sold": keep them, saved as one receipt with the chosen payment, then leave
  async function saveAndLeave() {
    try {
      const id = await saveReceipt(db, items.map((item) => item.saleId), method);
      await saveSukliCash(id);
    } catch (error) {
      sarryAlert(t("scanSell.couldntSaveReceipt"), String(error));
      return;
    }
    setItems([]);
    leaveCounter();
  }

  // The list on screen: the same item in ONE row ("2 × Egg"), the newest on
  // top. Undo still takes back only the last one scanned.
  const rows: { name: string; count: number; amount: number }[] = [];
  // Walk from the newest to the oldest, so the newest item's row comes first
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i];
    const existing = rows.find((r) => r.name === item.name);
    if (existing !== undefined) {
      existing.count = existing.count + item.quantity;
      existing.amount = existing.amount + item.price * item.quantity;
    } else {
      rows.push({ name: item.name, count: item.quantity, amount: item.price * item.quantity });
    }
  }

  let total = 0;
  let pieces = 0;
  for (const item of items) {
    total = total + item.price * item.quantity;
    pieces = pieces + item.quantity;
  }

  // Snap's switches are reachable from the message pill when Snap can run here
  const snapAvailable = LiveScanner !== null && !snapNeedsDevBuild();
  // Idle words follow hands-free (it loads after the screen opens, so the
  // stored message is swapped here)
  const shownMessage =
    snapAvailable && message === t("counter.scanOrSnap") ? (handsFree ? t("snap.hintLooking") : t("snap.hintTap")) : message;

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 12 }]}>
      {/* Top: title + Exit */}
      <View style={styles.topRow}>
        {/* The same cartoon as Counter Mode on Home and in More */}
        <SarryIcon name="counter" size={font(26)} />
        <Text style={styles.title}>{t("counter.title")}</Text>
        <Button
          title={t("counter.exit")}
          cartoon="pin-lock"
          color="grey"
          outline
          size="small"
          accessibilityLabel={t("counter.exitLabel")}
          onPress={handleExit}
        />
      </View>

      {/* Camera (rests 2 seconds after each scan) */}
      <View style={[styles.cameraArea, { height: cameraHeight }]}>
        {LiveScanner !== null ? (
          // The live camera keeps running while it rests (paused), so the
          // next scan is instant; the ✓ / ✕ shows on top (tap = scan now)
          <LiveScanner
            onScanned={handleScanned}
            onFrame={handleLiveFrame}
            handsFree={handsFree}
            // Also resting behind Sukli, the Snap switches and the receipt: an
            // item in view would be sold without anyone seeing it
            paused={!scanning || pickerOpen || snapPaused || sukliOpen || snapModeOpen || receiptId !== null}
            overlay={
              // Only with something to say: what just sold, or a problem. Otherwise
              // the camera stays in view (not while Snap looks or asks: nothing is sold yet)
              !scanning && !snapPaused && (messageIsError || soldMark !== null) ? (
                <Pressable
                  style={styles.pausedBox}
                  onPress={() => setScanning(true)}
                  disabled={outProduct !== null}
                  accessibilityRole="button"
                  accessibilityLabel={t("counter.scanNow")}
                >
                  {messageIsError ? (
                    // Shakes once as it appears: "that didn't work"
                    <Shake trigger={1}>
                      <Icon name="cancel" size={56} color={colors.red} />
                    </Shake>
                  ) : soldMark !== null ? (
                    <SoldMark product={soldMark} />
                  ) : null}
                  {outProduct !== null ? null : <Text style={styles.scanNow}>{t("counter.scanNow")}</Text>}
                </Pressable>
              ) : undefined
            }
          />
        ) : scanning && !pickerOpen && !snapPaused && !sukliOpen && !snapModeOpen && receiptId === null ? (
          <BarcodeScanner
            onScanned={handleScanned}
            onSnap={snapNeedsDevBuild() ? undefined : handleSnap}
            onAutoPicture={!snapNeedsDevBuild() && handsFree ? handleAutoPicture : undefined}
          />
        ) : (
          // Resting 2 seconds after a scan. Tap to scan the next one right away.
          <Pressable
            style={styles.pausedBox}
            onPress={() => setScanning(true)}
            accessibilityRole="button"
            accessibilityLabel={t("counter.scanNow")}
          >
            {messageIsError ? (
              <Shake trigger={1}>
                <Icon name="cancel" size={56} color={colors.red} />
              </Shake>
            ) : (
              <CheckDraw size={56} color={colors.green} />
            )}
            <Text style={styles.scanNow}>{t("counter.scanNow")}</Text>
          </Pressable>
        )}
        {/* On top of the camera */}
        <SnapBusy active={snapLooking} />
      </View>
      {/* Snap details (Sarry Dev + Settings → Scanning → Show Snap details) */}
      {showDetails && snapReadout !== "" ? <Text style={styles.snapReadout}>{snapReadout}</Text> : null}
      {/* After a Snap: 3 big choices right here. Otherwise the message. */}
      {snapResult !== null ? (
        <SnapChoices result={snapResult} onPick={handleSnapPicked} onNone={handleSnapNone} />
      ) : teachSnap.offer !== null && !messageIsError && !snapLooking ? (
        // Snap was wrong and the right item is sold: offer to teach it
        <TeachSnapCard offer={teachSnap.offer} onTeach={teachSnap.teach} onNotNow={teachSnap.notNow} />
      ) : (
        // The same colored pill as Scan to sell. Idle: words that say how Snap
        // works now. Shimmer only while Snap reads. Tap = the Snap switches.
        <Pressable
          style={[styles.messagePill, messageIsError ? styles.messageError : styles.messageOk]}
          onPress={() => setSnapModeOpen(true)}
          disabled={!snapAvailable || messageIsError || snapLooking}
          accessibilityRole="button"
          accessibilityLabel={shownMessage}
        >
          {snapLooking ? (
            <ShimmerText text={message} style={styles.message} />
          ) : (
            <Text style={[styles.message, { color: messageIsError ? colors.red : colors.green }]} numberOfLines={2}>
              {shownMessage}
            </Text>
          )}
          {snapAvailable && !messageIsError && !snapLooking ? (
            <Icon name="tune" size={font(16)} color={colors.green} />
          ) : null}
        </Pressable>
      )}

      <SnapModeSheet
        visible={snapModeOpen}
        handsFree={handsFree}
        sellsItself={snapAuto}
        hasNothingPhotos={nothingCount >= MIN_NOTHING_PHOTOS}
        onHandsFree={setHandsFree}
        onSellsItself={setSnapAuto}
        onClose={() => setSnapModeOpen(false)}
      />

      {/* The app says 0 left, but the item may be right here: fix it and sell */}
      {outProduct !== null ? (
        <View style={styles.buttonRow}>
          <Button
            title={t("scanSell.fixStockSell")}
            cartoon="sell"
            color="green"
            size="small"
            style={styles.flex1}
            onPress={fixStockAndSell}
          />
          <Button
            title={t("scanSell.skip")}
            color="grey"
            outline
            size="small"
            style={styles.flex1}
            onPress={skipOutProduct}
          />
        </View>
      ) : null}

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
        {/* Hops a little each time the total changes */}
        <Hop trigger={total}>
          <Money value={total} size={38} color={colors.white} />
        </Hop>
      </Gradient>

      {/* This customer's list: the same item in one row, newest on top */}
      {/* While Snap asks, its answer takes the room: squeezed, the list was only
          an empty strip, and the total above already says the amount */}
      {snapResult !== null ? (
        <View style={styles.flex1} />
      ) : (
        <FlatList
          style={styles.list}
          data={rows}
          keyExtractor={(row) => row.name}
          ListEmptyComponent={<Text style={styles.empty}>{t("counter.empty")}</Text>}
          renderItem={({ item }) => (
            // A new item's row slides in from above; the same item again
            // rolls its price up (₱15 → ₱30); an undo rolls it back down
            <Animated.View entering={FadeInDown.duration(180)} style={styles.row}>
              <Text style={styles.itemName} numberOfLines={1}>
                {item.count > 1 ? `${item.count} × ` : ""}
                {item.name}
              </Text>
              <RollText text={formatPeso(item.amount)} value={item.amount} style={styles.itemPrice} />
              <Pressable
                style={styles.removeItem}
                onPress={() => removeByName(item.name)}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel={t("scanSell.removeItem", { name: item.name })}
              >
                <Icon name="close" size={font(18)} color={colors.textMuted} />
              </Pressable>
            </Animated.View>
          )}
        />
      )}

      <View style={styles.buttonRow}>
        <Button
          title={t("counter.pick")}
          cartoon="catalogue"
          color="blue"
          outline
          size="small"
          style={styles.flex1}
          onPress={() => setPickerOpen(true)}
        />
        <Button
          title={t("counter.again")}
          cartoon="sell"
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
          mIcon="undo"
          color="grey"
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

      <Button title={t("counter.next")} mIcon="done-all" color="green" size="big" onPress={handleNext} />


      <ProductPicker
        visible={pickerOpen}
        title={t("counter.pickTitle")}
        confirmLabel={t("counter.pickConfirm")}
        onCancel={() => setPickerOpen(false)}
        onConfirm={handlePicked}
      />
      <Sheet visible={sukliOpen} title={t("counter.sukliTitle")} onClose={() => setSukliOpen(false)}>
        <ChangeCalculator total={total} onGivenChange={setSukliGiven} initialGiven={sukliGiven} />
        <Button
          title={t("counter.next")}
          mIcon="done-all"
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
        startCashGiven={receiptCashGiven}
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
    snapReadout: {
      fontSize: font(11),
      color: colors.textMuted,
      textAlign: "center",
      marginTop: 4,
    },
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
      fontFamily: fonts.title,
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
      marginTop: 10,
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    messagePill: {
      alignSelf: "center",
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginVertical: 8,
      paddingVertical: 6,
      paddingHorizontal: 14,
      borderRadius: 999,
    },
    messageOk: {
      backgroundColor: colors.greenBg,
    },
    messageError: {
      backgroundColor: colors.redBg,
    },
    message: {
      fontSize: font(15),
      fontFamily: fonts.label,
      textAlign: "center",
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
      fontFamily: fonts.label,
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
      fontFamily: fonts.label,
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
    // The items in ONE card with lines between them (like Scan to sell),
    // instead of a card per item
    list: {
      flex: 1,
      marginVertical: 8,
      paddingHorizontal: 14,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    empty: {
      fontSize: font(15),
      color: colors.textMuted,
      textAlign: "center",
      marginTop: 16,
    },
    removeItem: {
      marginLeft: 10,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      minHeight: minTap,
      borderBottomWidth: 1,
      borderBottomColor: colors.dividerLight,
    },
    itemName: {
      flex: 1,
      fontSize: font(16),
      color: colors.text,
    },
    itemPrice: {
      fontSize: font(16),
      fontFamily: fonts.money,
      color: colors.text,
    },
    buttonRow: {
      flexDirection: "row",
      gap: 8,
    },
    paidBy: {
      fontSize: font(13),
      fontFamily: fonts.label,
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
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    methodTextOn: {
      color: colors.white,
    },
  });
}

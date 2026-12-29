import { router, useFocusEffect, useLocalSearchParams, useNavigation } from "expo-router";
import { NavigationAction, usePreventRemove } from "expo-router/react-navigation";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { rememberProduct } from "@/peek";
import { FlatList, Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import BarcodeScanner from "@/components/BarcodeScanner";
import Button from "@/components/Button";
import CheckDraw from "@/components/CheckDraw";
import Icon from "@/components/Icon";
import ShimmerText from "@/components/motion/loaders/ShimmerText";
import SnapBusy from "@/components/SnapBusy";
import RollText from "@/components/RollText";
import Shake from "@/components/Shake";
import SnapModeSheet from "@/components/SnapModeSheet";
import Input from "@/components/Input";
import KeyboardSafe from "@/components/KeyboardSafe";
import ProductPicker, { PickedItem } from "@/components/ProductPicker";
import QuickModal from "@/components/QuickModal";
import SarryIcon from "@/components/SarryIcon";
import Money from "@/components/Money";
import ReceiptModal from "@/components/ReceiptModal";
import ScreenTip from "@/components/ScreenTip";
import SarrySays from "@/components/SarrySays";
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
  snapPicks,
  EARN_PICKS,
  snapWasWrong,
  timesNote,
  LiveFrame,
  prepareSnap,
  scoresNote,
  SnapResult,
  snapNeedsDevBuild,
  MIN_NOTHING_PHOTOS,
} from "@/snap";
import { snapSellsItself } from "@/snapSelling";
import { showUtangPrivacyOnce } from "@/utangPrivacy";
// The live camera, if this build has it (null = the older BarcodeScanner)
import { LiveScanner } from "@/liveCamera";

import { categoryIcon } from "@/categoryIcon";
import { photoUri } from "@/photos";
import { packBreakdown } from "@/packs";

import { askYesNo } from "@/confirm";
import { afterSale } from "@/celebrate";
import { saleDone, scanError, scanOk } from "@/feedback";
import { isOverLimit } from "@/utang";
import {
  addCustomer,
  addUtangEntry,
  countStock,
  CustomerWithBalance,
  getActiveProductByBarcode,
  getProductById,
  getSetting,
  getCustomersWithBalance,
  saveReceipt,
  sell,
  undoSale,
  Product,
  getNothingPhotos,
} from "@/db";
import { logSpeed } from "@/speedLog";
import { cardShadow, fonts, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { sarryAlert } from "@/dialog";
import { askPrice, hasNoPrice } from "@/askPrice";
import { waitForSaves } from "@/pendingSave";
import { useOpenBasket } from "@/openBasket";

// One line on the "This customer" list
type SoldItem = {
  saleId: number;
  productId: number;
  name: string;
  price: number;
  quantity: number; // 1 from a scan; more from Pick
};

// How long the camera rests after each scan (milliseconds). 2000 = 2 seconds.
// Long enough to move the item away so one scan doesn't sell twice.
const PAUSE_MS = 2000;

// This file is the route "/sell": every scan sells 1.
export default function SellScreen() {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  // Room for the phone's own bottom bar (◁ ○ □ buttons), so our buttons stay visible
  const insets = useSafeAreaInsets();
  // The camera box: 280 high, but at most 36% of the screen (small phones
  // still see the list and the buttons). useWindowDimensions = screen size.
  const { height: screenHeight } = useWindowDimensions();
  const cameraHeight = Math.min(280, Math.round(screenHeight * 0.36));

  // Sell (every scan sells 1) or Price check (a scan only SHOWS the price).
  // useLocalSearchParams reads the link that opened this screen:
  // "/sell?mode=price" (the Price check tile) starts in Price check.
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<"sell" | "price">(params.mode === "price" ? "price" : "sell");
  // Price check: the last product scanned (null = nothing yet)
  const [checked, setChecked] = useState<Product | null>(null);

  // Is the camera looking for a code right now?
  const [scanning, setScanning] = useState(true);
  // What happened with the last scan (shown under the camera)
  const [message, setMessage] = useState(
    params.mode === "price" ? t("price.scanHint") : snapNeedsDevBuild() ? t("counter.scanHint") : t("counter.scanOrSnap")
  );
  const [messageIsError, setMessageIsError] = useState(false);
  // An unknown code we can offer to add. null = none.
  const [unknownCode, setUnknownCode] = useState<string | null>(null);
  // The app says 0 left: offer to fix the stock and sell. null = none.
  const [outProduct, setOutProduct] = useState<Product | null>(null);
  // Everything sold to the current customer
  const [items, setItems] = useState<SoldItem[]>([]);
  // The app was killed with items on the list: they come back (src/openBasket.ts)
  useOpenBasket(db, "open_basket_sell", items, (unfinished) => {
    setItems(unfinished);
    let pieces = 0;
    let sum = 0;
    for (const item of unfinished) {
      pieces = pieces + item.quantity;
      sum = sum + item.price * item.quantity;
    }
    sarryAlert(t("scanSell.unfinishedTitle"), t("scanSell.unfinishedMessage", { count: pieces, total: formatPeso(sum) }));
  });
  // The last product sold, for "+1 again" (many of the same: no rescanning)
  const [lastProduct, setLastProduct] = useState<Product | null>(null);
  // What the resting camera shows as just sold (null = nothing just sold)
  const [soldMark, setSoldMark] = useState<Product | null>(null);
  // "Pick": choose products that have no barcode
  const [productPickerOpen, setProductPickerOpen] = useState(false);
  // The "Put on utang" customer list: open or not, and who's on it
  const [pickerOpen, setPickerOpen] = useState(false);
  // What's typed in that list's box: it searches, or names a new customer
  const [customerSearch, setCustomerSearch] = useState("");
  // True while saving, so a double tap saves only once. A ref, not state: it
  // changes at once, without waiting for a redraw.
  const savingRef = useRef(false);
  // Counts barcodes, so a hands-free answer that started before one is thrown
  // away instead of selling the same item twice
  const barcodeCountRef = useRef(0);
  // A scanned code that went to "Add product" (null = none)
  const addedBarcodeRef = useRef<string | null>(null);
  // Snap (the shutter on the camera): true while the model looks at the
  // photo, then the best 3 products (null = sheet closed)
  const [snapLooking, setSnapLooking] = useState(false);
  const [snapResult, setSnapResult] = useState<SnapResult | null>(null);
  // May Snap sell without a tap? Never since 1.11 (src/snapSelling.ts)
  const [snapAuto, setSnapAuto] = useState(false);
  // How many "Not an item" photos there are (Snap asks first with fewer than MIN_NOTHING_PHOTOS)
  const [nothingCount, setNothingCount] = useState(0);
  // The sheet from the message pill's Snap switches
  const [snapModeOpen, setSnapModeOpen] = useState(false);
  // Settings → "Hands-free Snap" (on unless turned off): recognize items
  // without tapping Snap. The watcher remembers the last pictures (a ref:
  // it stays the same object while the screen is open).
  const [handsFree, setHandsFree] = useState(false);
  // Show the Snap details (scores, light, speed) under the camera? (testing)
  const [showDetails, setShowDetails] = useState(false);
  const showDetailsRef = useRef(false);
  const handsFreeRef = useRef(new HandsFreeSnap());
  // A tap on Snap is being checked / how many taps so far (so a hands-free
  // answer that started before the tap is thrown away, not sold twice)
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

  // When the screen opens: get Snap ready (model + numbers in memory) so the
  // first snap is quick, and read the auto-sell choice. No await: the screen
  // doesn't wait for it.
  useEffect(() => {
    if (snapNeedsDevBuild()) {
      return;
    }
    prepareSnap(db).catch(() => {});
    // Snap never sells without a tap since 1.11 (src/snapSelling.ts), also on
    // a phone where the old switch was saved as on.
    getSetting(db, "snap_sells_itself")
      .then((saved) => setSnapAuto(snapSellsItself(saved)))
      .catch((error) => console.log("Couldn't load the Snap choice:", error));
    getSetting(db, "snap_hands_free")
      .then((saved) => setHandsFree(saved !== "0"))
      .catch((error) => console.log("Couldn't load the Snap choice:", error));
    // With too few "Not an item" photos Snap asks first (the Snap switches say so)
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
  // registered right away (Undo is there); a close one shows the 3 choices.
  async function handleAutoPicture(uri: string, size: { width: number; height: number }) {
    if (snapResult !== null || snapLooking) {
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
    if (look.kind === "choose" || (mode === "sell" && (!snapAuto || !snapKnows(top.id)))) {
      setSnapResult(look.result);
    } else if (mode === "price") {
      scanOk();
      setChecked(look.result.choices[0].product);
      setMessage(t("price.scanNext"));
      setMessageIsError(false);
    } else {
      const saleId = await sellOne(top);
      handsFreeSaleRef.current = saleId;
      if (saleId !== null) {
        snapSaleRef.current = { saleId: saleId, productId: top.id };
      }
    }
  }

  // The live camera sent a frame: hands-free (a few per second), or right
  // after the Snap pill was tapped (manual)
  async function handleLiveFrame(frame: LiveFrame) {
    if (snapResult !== null || snapLooking || !scanning) {
      return;
    }
    if (frame.manual) {
      // Refs, not state: the hands-free check below reads them while it runs
      tapCountRef.current = tapCountRef.current + 1;
      tapRunningRef.current = true;
      setSnapLooking(true);
      setMessage(t("snapResults.looking"));
      setMessageIsError(false);
      const startedAt = Date.now();
      try {
        const look = await embedLiveFrame(frame);
        const result = await findTopForLook(db, look);
        logSpeed("snapTap", Date.now() - startedAt);
        if (showDetailsRef.current) {
          setSnapReadout(`tap: ${Date.now() - startedAt} ms (${timesNote()}) · ${frameInfo(look)} · ${scoresNote(result)}`);
        }
        await showSnapResult(result);
      } catch (error) {
        setMessage(`${t("snapResults.failed")}: ${String(error)}`);
        setMessageIsError(true);
      }
      tapRunningRef.current = false;
      setSnapLooking(false);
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
  const [customers, setCustomers] = useState<CustomerWithBalance[]>([]);
  // The receipt popup after "Done", and the time printed on it
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [receiptTime, setReceiptTime] = useState("");
  // The saved receipt's id (More → Receipts). null = not saved yet.
  const [receiptId, setReceiptId] = useState<number | null>(null);

  // Back from "Add product" for a scanned code: the customer is still holding
  // it, so sell 1 without scanning again. Not saved (back without adding) =
  // no product with that code, and nothing happens.
  async function sellAddedProduct() {
    const code = addedBarcodeRef.current;
    if (code === null) {
      return;
    }
    addedBarcodeRef.current = null;
    try {
      await waitForSaves(); // the new product may still be saving
      const product = await getActiveProductByBarcode(db, code);
      if (product !== null) {
        setScanning(false);
        await sellOne(product);
      }
    } catch (error) {
      setMessage(t("counter.couldntSell", { error: String(error) }));
      setMessageIsError(true);
    }
  }
  useFocusEffect(useCallback(() => {
    sellAddedProduct();
  }, []));

  // After a pause, turn the camera back on.
  // setTimeout(fn, ms) asks JavaScript to run fn later. The app keeps running
  // meanwhile (the event loop runs it when the time is up).
  // The `return` function runs if the screen closes first, so the timer is cancelled.
  useEffect(() => {
    if (
      scanning ||
      unknownCode !== null ||
      outProduct !== null ||
      pickerOpen ||
      productPickerOpen ||
      receiptOpen ||
      snapLooking ||
      snapResult !== null
    ) {
      return; // camera already on, or waiting for the user to decide
    }
    const timer = setTimeout(() => {
      setScanning(true);
    }, PAUSE_MS);
    return () => clearTimeout(timer);
  }, [scanning, unknownCode, outProduct, pickerOpen, productPickerOpen, receiptOpen, snapLooking, snapResult]);

  // Snap: the camera took a picture of an item with no barcode
  async function handleSnap(uri: string, size: { width: number; height: number }) {
    setScanning(false);
    setSnapLooking(true);
    setMessage(t("snapResults.looking"));
    setMessageIsError(false);
    try {
      await showSnapResult(await findTopSnapProducts(db, uri, size));
    } catch (error) {
      setMessage(`${t("snapResults.failed")}: ${String(error)}`);
      setMessageIsError(true);
    }
    setSnapLooking(false);
  }

  // After a Snap: no photos yet / sell a clear one (auto-sell) / 3 choices
  async function showSnapResult(result: SnapResult) {
    if (result.choices.length === 0) {
      setMessage(t("snapResults.noPhotos"));
      setMessageIsError(true);
    } else if (snapAuto && mode === "sell" && result.tapWinner && snapKnows(result.choices[0].product.id)) {
      // Sure + Snap knows this item: sell it right away, like a barcode
      // (Undo is right there). Not learned from: nobody confirmed it.
      setScanning(false); // rest the camera, like after a barcode
      const product = result.choices[0].product;
      const saleId = await sellOne(product);
      if (saleId !== null) {
        snapSaleRef.current = { saleId: saleId, productId: product.id };
      }
    } else {
      setScanning(false); // the camera rests while the choices show
      setSnapResult(result);
    }
  }

  // "None of these": if Snap was sure, its number 1 was wrong
  function handleSnapNone() {
    if (snapResult !== null && snapResult.sure && snapResult.choices.length > 0) {
      snapWasWrong(db, snapResult.choices[0].product.id);
    }
    if (snapResult !== null && mode === "sell") {
      teachSnap.rememberMissed(snapResult); // the next Pick may be this item
    }
    setSnapResult(null);
    // Nothing was sold, so no ✓ rest: back to scanning, with the normal hint
    showScanHint();
    setScanning(true);
  }

  // The message pill's normal words for the current mode
  function showScanHint() {
    if (mode === "price") {
      setMessage(t("price.scanHint"));
    } else {
      setMessage(snapNeedsDevBuild() ? t("counter.scanHint") : t("counter.scanOrSnap"));
    }
    setMessageIsError(false);
  }

  // A product tapped in the Snap choices: sell it (or show its price), and
  // let Snap learn from this snap (no await: the sale doesn't wait for it)
  async function handleSnapPick(product: Product) {
    let learning: Promise<number | null> | null = null;
    // Guess 2 or 3 was the right one: after the sale we ask to teach Snap
    // (a Price check sells nothing, so there it learns quietly as before)
    const result = snapResult;
    const corrected = result !== null && mode === "sell" && result.choices[0].product.id !== product.id;
    if (snapResult !== null) {
      if (!corrected) {
        learning = learnFromSnap(db, product.id, snapResult);
      }
      // The 3rd right pick in a row: Snap now knows it. Said a moment after
      // the sale's own message, so both are seen.
      recordSnapPick(db, snapResult, product.id).then((learned) => {
        if (learned) {
          setTimeout(() => {
            setMessage(t("snap.learnedIt", { name: product.name }));
            setMessageIsError(false);
          }, 1200);
        }
      });
    }
    setSnapResult(null);
    if (mode === "price") {
      scanOk();
      setChecked(product);
      setMessage(t("price.scanNext"));
      setMessageIsError(false);
    } else {
      const saleId = await sellOne(product);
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
  }

  async function handleScanned(code: string) {
    barcodeCountRef.current = barcodeCountRef.current + 1;
    setScanning(false); // rest the camera (the effect above turns it back on)
    try {
      const product = await getActiveProductByBarcode(db, code);

      if (product === null) {
        scanError();
        setUnknownCode(code);
        setMessage(t("scanSell.unknownCode", { code: code }));
        setMessageIsError(true);
        return;
      }

      // Price check: show it, sell nothing
      if (mode === "price") {
        scanOk();
        setChecked(product);
        setMessage(t("price.scanNext"));
        setMessageIsError(false);
        return;
      }

      await sellOne(product);
    } catch (error) {
      setMessage(t("counter.couldntSell", { error: String(error) }));
      setMessageIsError(true);
    }
  }

  // Sell 1 of a product and add it to this customer's list.
  // (A scan in Sell mode, or "Sell 1" on the price check card.)
  // Gives back the new sale's id (null = not sold).
  async function sellOne(scanned: Product): Promise<number | null> {
    // "Price later" product: ask the price first, never sell for ₱0
    let product = scanned;
    if (hasNoPrice(product)) {
      const ready = await askPrice(product);
      if (ready === null) {
        return null;
      }
      product = ready;
    }
    try {
      const saleId = await sell(db, product, 1);
      if (saleId === null) {
        scanError();
        setScanning(false); // waits for "Sell it" or Skip
        setOutProduct(product);
        setMessage(t("scanSell.outOfStock", { name: product.name }));
        setMessageIsError(true);
        return null;
      }

      // Add to this customer's list: a NEW array with the new item at the end.
      // (current) => ... uses the newest list, even if another sale finished
      // just before this one and the screen hasn't redrawn yet.
      const newItem: SoldItem = {
        saleId: saleId,
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity: 1,
      };
      setItems((current) => [...current, newItem]);
      setLastProduct(product);
      setSoldMark(product);
      afterSale(db); // Sarry: first sale / milestone / goal? (no await)
      scanOk();
      if (product.trackStock) {
        setMessage(t("scanSell.soldLeft", { name: product.name, count: product.stock - 1 }));
      } else {
        setMessage(t("counter.sold", { name: product.name }));
      }
      setMessageIsError(false);
      return saleId;
    } catch (error) {
      setMessage(t("counter.couldntSell", { error: String(error) }));
      setMessageIsError(true);
      return null;
    }
  }

  // "Sell 1" on the price check card: sell it, then back to Sell mode so
  // the next scans sell too (the customer decided to buy)
  async function sellChecked() {
    if (checked === null) {
      return;
    }
    const product = checked;
    setChecked(null);
    setMode("sell");
    await sellOne(product);
  }

  function chooseMode(next: "sell" | "price") {
    setMode(next);
    setChecked(null);
    setSoldMark(null);
    if (next === "price") {
      setMessage(t("price.scanHint"));
    } else {
      setMessage(snapNeedsDevBuild() ? t("counter.scanHint") : t("counter.scanOrSnap"));
    }
    setMessageIsError(false);
  }

  // "+1 again": sell one more of the last product, without scanning it.
  // Read it fresh, so the "N left" message counts this sale too.
  async function handleAgain() {
    if (lastProduct === null) {
      return;
    }
    try {
      const fresh = await getProductById(db, lastProduct.id);
      if (fresh !== null) {
        await sellOne(fresh);
      }
    } catch (error) {
      setMessage(t("counter.couldntSell", { error: String(error) }));
      setMessageIsError(true);
    }
  }

  // "Pick": products without a barcode, each with how many
  async function handlePicked(picked: PickedItem[]) {
    setProductPickerOpen(false);
    try {
      for (const pickedItem of picked) {
        // "Price later" product: ask the price first, never sell for ₱0
        let item = pickedItem;
        if (hasNoPrice(item.product)) {
          const ready = await askPrice(item.product);
          if (ready === null) {
            continue;
          }
          item = { ...item, product: ready };
        }
        const saleId = await sell(db, item.product, item.quantity);
        if (saleId === null) {
          sarryAlert(t("counter.outOfStock", { name: item.product.name }));
          continue;
        }
        const newItem: SoldItem = {
          saleId: saleId,
          productId: item.product.id,
          name: item.product.name,
          price: item.product.price,
          quantity: item.quantity,
        };
        setItems((current) => [...current, newItem]);
        setLastProduct(item.product);
        afterSale(db); // no await
        if (picked.length === 1) {
          teachSnap.offerMissed(item.product, saleId);
        }
      }
      scanOk();
    } catch (error) {
      sarryAlert(t("counter.couldntSell", { error: String(error) }));
    }
  }

  // The app said 0 left, but the item is in the customer's hand: the shelf
  // count was off. Save that as a shelf count (so it shows in the records),
  // then sell it. Undo puts it back, because it really is on the shelf.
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
        await sellOne({ ...fresh, stock: newStock });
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

  // Undo the last item on this customer's list
  async function handleUndo() {
    if (items.length > 0) {
      await removeItem(items[items.length - 1]);
    }
  }

  // The × on a row ("wag na yung Coke"): takes back the newest of that item,
  // whatever was sold after it
  async function removeByName(name: string) {
    for (let i = items.length - 1; i >= 0; i--) {
      if (items[i].name === name) {
        await removeItem(items[i]);
        return;
      }
    }
  }

  // Take one line off the list: stock back, sale gone
  async function removeItem(last: SoldItem) {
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
      // .filter = a new array without that line
      setItems((current) => current.filter((item) => item.saleId !== last.saleId));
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
      sarryAlert(t("scanSell.couldntUndo"), String(error));
    }
    savingRef.current = false;
  }

  function newCustomer() {
    setItems([]);
    setLastProduct(null);
    setSoldMark(null);
    setMessage(snapNeedsDevBuild() ? t("counter.scanHint") : t("counter.scanOrSnap"));
    setMessageIsError(false);
  }

  // "Done": save the receipt and show it (if anything was sold), then start over
  async function finishCustomer() {
    if (savingRef.current) {
      return;
    }
    if (items.length === 0) {
      newCustomer();
      return;
    }
    savingRef.current = true;
    try {
      // Paid in cash unless they tap GCash / Maya on the receipt
      const id = await saveReceipt(db, items.map((item) => item.saleId), "cash");
      setReceiptId(id);
    } catch (error) {
      savingRef.current = false;
      sarryAlert(t("scanSell.couldntSaveReceipt"), String(error));
      return;
    }
    savingRef.current = false;
    // The time on the receipt, e.g. "Oct 18, 2026, 2:05 PM"
    setReceiptTime(
      new Date().toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })
    );
    setReceiptOpen(true);
    saleDone();
  }

  function closeReceipt() {
    setReceiptOpen(false);
    setReceiptId(null);
    newCustomer();
  }

  // Open the customer list (camera pauses while it's open)
  async function openPicker() {
    try {
      const loaded = await getCustomersWithBalance(db);
      setCustomers(loaded);
      setCustomerSearch("");
      setScanning(false);
      setPickerOpen(true);
    } catch (error) {
      sarryAlert(t("scanSell.couldntLoadCustomers"), String(error));
    }
  }

  // Close the customer list without choosing: nothing happened, so no ✓ rest
  function closePicker() {
    setPickerOpen(false);
    setScanning(true);
  }

  // A new name typed in the customer list: add the person, and put this
  // basket on their utang in the same tap
  async function addCustomerAndPutOnUtang(name: string) {
    if (savingRef.current) {
      return;
    }
    savingRef.current = true;
    let added: CustomerWithBalance | undefined;
    try {
      await addCustomer(db, name);
      const loaded = await getCustomersWithBalance(db);
      setCustomers(loaded);
      added = loaded.find((customer) => customer.name === name);
    } catch (error) {
      sarryAlert(t("scanSell.couldntSaveUtang"), String(error));
    }
    savingRef.current = false;
    if (added !== undefined) {
      await putOnUtang(added);
      await showUtangPrivacyOnce(db); // the first customer only, after the sale is saved
    }
  }

  // Turn this customer's items into one line, e.g. "Coke Mismo ×2, Skyflakes"
  // The items grouped by name: [{ name: "Coke Mismo", count: 2, price: 20 }, ...]
  function groupItems(): { name: string; count: number; price: number }[] {
    // `counts` is a normal local array (not state), so changing it here is fine.
    const counts: { name: string; count: number; price: number }[] = [];
    for (const item of items) {
      // .find gives the first match, or undefined if there is none
      const existing = counts.find((c) => c.name === item.name);
      if (existing !== undefined) {
        existing.count = existing.count + item.quantity;
      } else {
        counts.push({ name: item.name, count: item.quantity, price: item.price });
      }
    }
    return counts;
  }

  // The list on screen: the same item in ONE row ("2 × Egg"), the newest on
  // top. Undo still takes back only the last one scanned.
  function basketRows(): { name: string; count: number; amount: number }[] {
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
    return rows;
  }

  // Turn this customer's items into one line, e.g. "Coke Mismo ×2, Skyflakes"
  function describeItems(): string {
    const parts = groupItems().map((c) => {
      return c.count > 1 ? `${c.name} ×${c.count}` : c.name;
    });
    // .join(", ") glues the parts with a comma between them
    return parts.join(", ");
  }

  async function putOnUtang(customer: CustomerWithBalance) {
    // A double tap writes the utang only once (and an emptied list writes nothing)
    if (savingRef.current || items.length === 0) {
      return;
    }
    savingRef.current = true;
    // Over their utang limit? Ask first.
    if (isOverLimit(customer.balance, total, customer.utangLimit)) {
      const ok = await askYesNo(
        t("customer.overLimitTitle"),
        t("customer.overLimitMessage", {
          name: customer.name,
          after: formatPeso(customer.balance + total),
          limit: formatPeso(customer.utangLimit ?? 0),
        }),
        t("customer.addAnyway"),
        t("common.cancel")
      );
      if (!ok) {
        savingRef.current = false;
        return;
      }
    }
    try {
      // The items are already sold (stock down, sales saved).
      // This only writes down who still has to pay for them.
      // Keep it as a receipt, marked with who owes it, and link the utang to
      // that receipt (voiding the receipt then also removes the utang)
      const receiptId = await saveReceipt(db, items.map((item) => item.saleId), "cash", customer.id);
      await addUtangEntry(db, customer.id, describeItems(), total, true, receiptId); // from a sale
      setPickerOpen(false);
      newCustomer();
      // Said in the pill, with the done buzz: no popup to dismiss at the counter
      saleDone();
      setMessage(t("scanSell.putOnUtangDone", { total: formatPeso(total), name: customer.name }));
      setMessageIsError(false);
    } catch (error) {
      sarryAlert(t("scanSell.couldntSaveUtang"), String(error));
    }
    savingRef.current = false;
  }

  // Leaving this screen (back button, swipe, ←) while the list has items
  // that weren't finished with Done / Put on utang: ask first, so the cash
  // doesn't grow by itself. usePreventRemove(condition, callback) stops the
  // screen from closing while the condition is true and calls the callback.
  const navigation = useNavigation();
  // Where the user was going; after the list is emptied, we go there
  const [leaveAction, setLeaveAction] = useState<NavigationAction | null>(null);
  usePreventRemove(items.length > 0 && leaveAction === null, ({ data }) => {
    sarryAlert(t("leaveSale.title"), t("leaveSale.message", { count: pieces, total: formatPeso(total) }), [
      { text: t("leaveSale.stay"), style: "cancel" },
      { text: t("leaveSale.dontSell"), style: "destructive", onPress: () => cancelAndLeave(data.action) },
      { text: t("leaveSale.sold"), onPress: () => keepAndLeave(data.action) },
    ]);
  });

  // The list is empty now → really leave. (Not right after setItems: the
  // screen must redraw first, or usePreventRemove would stop us again.)
  useEffect(() => {
    if (leaveAction !== null && items.length === 0) {
      navigation.dispatch(leaveAction);
    }
  }, [leaveAction, items]);

  // "Don't sell": undo every sale on the list (stock back, cash back)
  async function cancelAndLeave(action: NavigationAction) {
    try {
      for (const item of items) {
        await undoSale(db, { id: item.saleId, productId: item.productId, productName: item.name, quantity: item.quantity });
      }
    } catch (error) {
      sarryAlert(t("scanSell.couldntUndo"), String(error));
      return;
    }
    setItems([]);
    setLeaveAction(action);
  }

  // "Sold (cash)": keep them, saved as a cash receipt like Done
  async function keepAndLeave(action: NavigationAction) {
    try {
      await saveReceipt(db, items.map((item) => item.saleId), "cash");
    } catch (error) {
      sarryAlert(t("scanSell.couldntSaveReceipt"), String(error));
      return;
    }
    setItems([]);
    setLeaveAction(action);
  }

  function skipUnknown() {
    setUnknownCode(null); // the effect turns the camera back on after the pause
    setMessage(snapNeedsDevBuild() ? t("counter.scanHint") : t("counter.scanOrSnap"));
    setMessageIsError(false);
  }

  // Add up this customer's total and how many pieces
  let total = 0;
  let pieces = 0;
  for (const item of items) {
    total = total + item.price * item.quantity;
    pieces = pieces + item.quantity;
  }

  // The customer list: names containing what's typed (capital letters don't matter)
  const typedName = customerSearch.trim();
  // People who already owe come first: they're the ones who usually take utang.
  // The list from the database is A to Z, and sort keeps that order within each group.
  const shownCustomers = customers
    .filter((customer) => customer.name.toLowerCase().includes(typedName.toLowerCase()))
    .sort((a, b) => (b.balance > 0 ? 1 : 0) - (a.balance > 0 ? 1 : 0));
  // Offer "add" only when that exact name isn't on the list yet
  const nameIsNew =
    typedName !== "" && !customers.some((customer) => customer.name.toLowerCase() === typedName.toLowerCase());
  // A price is showing: it's the hero, and the basket shrinks to its total and
  // its finish buttons so everything fits (Sell mode brings the rest back)
  const showingPrice = mode === "price" && checked !== null;
  // Waiting for a decision: tapping the camera mustn't skip it
  const waitingForChoice = unknownCode !== null || outProduct !== null;

  // The Snap switches on the message pill: only where Snap runs
  // Snap's switches are reachable from the message pill (Sell and Price check, live camera)
  const showSnapMode = LiveScanner !== null && !snapNeedsDevBuild();
  // The idle words follow hands-free (the state loads after the screen opens,
  // so the stored message is swapped here, not when it is set)
  let shownMessage = message;
  if (showSnapMode && message === t("counter.scanOrSnap")) {
    shownMessage = handsFree ? t("snap.hintLooking") : t("snap.hintTap");
  } else if (showSnapMode && message === t("price.scanHint")) {
    shownMessage = handsFree ? t("snap.hintPriceLooking") : t("snap.hintPriceTap");
  }
  const hasNothingPhotos = nothingCount >= MIN_NOTHING_PHOTOS;

  // One line under Snap's best guess about learning it (or null)
  function snapHint(result: SnapResult): string | null {
    if (mode !== "sell" || !result.sure || result.choices.length === 0 || !snapAuto) {
      return null;
    }
    const best = result.choices[0].product;
    const picks = snapPicks(best.id);
    if (picks >= EARN_PICKS) {
      return hasNothingPhotos ? null : t("snap.knowsNeedsNothing", { min: MIN_NOTHING_PHOTOS });
    }
    return t("snap.oneMore", { count: EARN_PICKS - picks, name: best.name });
  }

  return (
    <View style={[styles.screen, { paddingBottom: 16 + insets.bottom }]}>
      {/* Sarry's tip, the first time only */}
      <ScreenTip id="sell" />

      {/* Sell | Price check */}
      <View style={styles.modeRow}>
        {(["sell", "price"] as const).map((m) => (
          <Pressable
            key={m}
            style={[styles.modeButton, mode === m ? styles.modeButtonOn : null]}
            onPress={() => chooseMode(m)}
            accessibilityRole="button"
            accessibilityState={{ selected: mode === m }}
          >
            {/* Sarry's cartoons (Price check = Home's tile); grey when not chosen, like the tabs */}
            {/* On the green (chosen) pill she sits on a white disc so her green shows, like Button */}
            <View style={mode === m ? styles.modeIconDisc : null}>
              <SarryIcon name={m === "sell" ? "sell" : "price-check"} size={font(20)} off={mode !== m} />
            </View>
            <Text style={[styles.modeText, mode === m ? styles.modeTextOn : null]}>
              {m === "sell" ? t("price.modeSell") : t("price.modePrice")}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Camera in a rounded frame. While it rests: a ✓ (sold) or ✕ (problem) */}
      <View style={[styles.cameraArea, { height: cameraHeight }]}>
        {LiveScanner !== null ? (
          // The live camera keeps running while it rests (paused), so the
          // next scan is instant; the ✓ / ✕ shows on top of it
          <LiveScanner
            onScanned={handleScanned}
            onFrame={handleLiveFrame}
            handsFree={handsFree}
            // Also resting behind the receipt and every sheet: an item in view
            // would be sold without anyone seeing it
            paused={!scanning || productPickerOpen || pickerOpen || receiptOpen || snapModeOpen}
            overlay={
              // Only with something to say: what just sold, or a problem. Otherwise
              // the camera stays in view (not while Snap asks: nothing is sold yet)
              !scanning && snapResult === null && (messageIsError || soldMark !== null) ? (
                <Pressable
                  style={styles.pausedBox}
                  onPress={() => setScanning(true)}
                  disabled={waitingForChoice}
                  accessibilityRole="button"
                  accessibilityLabel={t("counter.scanNow")}
                >
                  {messageIsError ? (
                    // Shakes once as it appears: "that didn't work"
                    <Shake trigger={1}>
                      <Icon name="cancel" size={64} color={colors.red} />
                    </Shake>
                  ) : soldMark !== null ? (
                    <SoldMark product={soldMark} />
                  ) : null}
                  {waitingForChoice ? null : <Text style={styles.scanNow}>{t("counter.scanNow")}</Text>}
                </Pressable>
              ) : undefined
            }
          />
        ) : scanning && !productPickerOpen && !pickerOpen && !receiptOpen && !snapModeOpen ? (
          <BarcodeScanner
            onScanned={handleScanned}
            onSnap={snapNeedsDevBuild() ? undefined : handleSnap}
            onAutoPicture={!snapNeedsDevBuild() && handsFree ? handleAutoPicture : undefined}
          />
        ) : (
          <View style={styles.pausedBox}>
            {messageIsError ? (
              <Shake trigger={1}>
                <Icon name="cancel" size={64} color={colors.red} />
              </Shake>
            ) : (
              <CheckDraw size={64} color={colors.green} />
            )}
          </View>
        )}
        <SnapBusy active={snapLooking} />
      </View>
      <SnapModeSheet
        visible={snapModeOpen}
        handsFree={handsFree}
        onHandsFree={setHandsFree}
        onClose={() => setSnapModeOpen(false)}
      />

      {/* Snap details (Sarry Dev + Settings → Scanning → Show Snap details) */}
      {showDetails && snapReadout !== "" ? <Text style={styles.snapReadout}>{snapReadout}</Text> : null}
      {/* After a Snap: 3 big choices right here. Otherwise: what happened
          with the last scan, as a colored pill */}
      {snapResult !== null ? (
        <SnapChoices
          result={snapResult}
          onPick={handleSnapPick}
          onNone={handleSnapNone}
          actionLabel={mode === "price" ? t("snapResults.tapForPrice") : t("snapResults.tapToSell")}
          hint={snapHint(snapResult)}
        />
      ) : teachSnap.offer !== null && !messageIsError && !snapLooking ? (
        // Snap was wrong and the right item is sold: offer to teach it
        <TeachSnapCard offer={teachSnap.offer} onTeach={teachSnap.teach} onNotNow={teachSnap.notNow} />
      ) : (
        // One line, same size as before. Idle: plain words that say how Snap
        // works right now (hands-free or tap). Shimmer ONLY while it reads.
        // Tap the pill = the Snap switches (SnapModeSheet).
        <Pressable
          style={[styles.messagePill, messageIsError ? styles.messageError : styles.messageOk]}
          onPress={() => setSnapModeOpen(true)}
          disabled={!showSnapMode || messageIsError || snapLooking}
          accessibilityRole="button"
          accessibilityLabel={shownMessage}
        >
          {snapLooking ? (
            <ShimmerText text={message} style={styles.messageText} />
          ) : (
            <Text
              style={[styles.messageText, { color: messageIsError ? colors.red : colors.green }]}
              // Two lines only with an empty basket ("₱20.00 added to ...'s
              // utang"). More lines make the camera shorter, and that must not
              // happen in the middle of scanning.
              numberOfLines={items.length === 0 ? 2 : 1}
            >
              {shownMessage}
            </Text>
          )}
          {showSnapMode && !messageIsError && !snapLooking ? (
            <Icon name="tune" size={font(16)} color={colors.green} />
          ) : null}
        </Pressable>
      )}

      {/* Unknown code: offer to add it (selling stops until a choice is made) */}
      {unknownCode !== null ? (
        <View style={styles.buttons}>
          <Button
            title={t("scanSell.addProduct")}
            cartoon="add-product"
            color="green"
            style={styles.flex1}
            onPress={() => {
              const code = unknownCode;
              skipUnknown();
              if (mode === "sell") {
                addedBarcodeRef.current = code; // sold when we come back (below)
              }
              router.push({ pathname: "/add", params: { barcode: code } });
            }}
          />
          <Button title={t("scanSell.skip")} color="grey" outline style={styles.flex1} onPress={skipUnknown} />
        </View>
      ) : null}

      {/* The app says 0 left, but the item may be right here: fix it and sell */}
      {outProduct !== null ? (
        <View style={styles.buttons}>
          <Button
            title={t("scanSell.fixStockSell")}
            cartoon="sell"
            color="green"
            style={styles.flex1}
            onPress={fixStockAndSell}
          />
          <Button title={t("scanSell.skip")} color="grey" outline style={styles.flex1} onPress={skipOutProduct} />
        </View>
      ) : null}

      {/* Price check, nothing scanned yet: Sarry is looking */}
      {mode === "price" && checked === null ? (
        <SarrySays pose="searching" kind="whisper" size={56} text={t("sarrySays.priceHint")} />
      ) : null}

      {/* Price check: the scanned product's price, big. Sells nothing. */}
      {mode === "price" && checked !== null ? (
        <View style={styles.priceCard}>
          <View style={styles.priceTop}>
            {/* Its own photo, like Snap's card; the category's icon without one */}
            {checked.photo !== null ? (
              <Image source={{ uri: photoUri(checked.photo) }} style={styles.priceIcon} />
            ) : (
              <View style={styles.priceIcon}>
                <SarryIcon name={categoryIcon(checked.category)} size={28} />
              </View>
            )}
            <Text style={styles.priceName} numberOfLines={2}>
              {checked.name}
            </Text>
          </View>
          <Money value={checked.price} size={40} color={colors.green} />
          <Text style={styles.priceStock}>
            {!checked.trackStock
              ? t("home.loose")
              : checked.stock === 0
                ? t("price.outOfStock")
                : packBreakdown(checked.stock, checked.packName, checked.packSize) ??
                  t("home.left", { count: checked.stock })}
          </Text>
          <View style={styles.buttons}>
            <Button
              title={t("price.sellOne")}
              cartoon="sell"
              color="green"
              disabled={checked.trackStock && checked.stock === 0}
              style={styles.flex1}
              onPress={sellChecked}
            />
            <Button
              title={t("price.open")}
              color="blue"
              outline
              style={styles.flex1}
              onPress={() => {
                rememberProduct(checked); // the product screen draws it at once
                router.push({ pathname: "/product/[id]", params: { id: checked.id } });
              }}
            />
          </View>
        </View>
      ) : null}

      {/* "This customer": like a bottom sheet with the total and the items */}
      <View style={[styles.sheet, mode === "price" ? styles.sheetQuiet : null, showingPrice ? styles.sheetCompact : null]}>
        <View style={styles.sheetTop}>
          <View>
            <Text style={styles.sheetLabel}>{t("scanSell.thisCustomer")}</Text>
            <Text style={styles.sheetCount}>
              {t("scanSell.items", { count: pieces })}
            </Text>
          </View>
          {/* Hops a little each time the total changes (an item added or removed) */}
          <Hop trigger={total}>
            <Text style={styles.total}>{formatPeso(total)}</Text>
          </Hop>
        </View>

        {showingPrice ? null : (
          <>
        <FlatList
          style={styles.list}
          // The same item in one row, newest on top
          data={basketRows()}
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

        {/* Adding to the list: the same row as Counter Mode */}
        <View style={styles.buttons}>
          <Button
            title={t("counter.pick")}
            cartoon="catalogue"
            color="blue"
            outline
            size="small"
            disabled={mode === "price"}
            style={styles.flex1}
            onPress={() => setProductPickerOpen(true)}
          />
          <Button
            title={t("counter.again")}
            cartoon="sell"
            color="green"
            outline
            size="small"
            disabled={mode === "price" || lastProduct === null}
            accessibilityLabel={
              lastProduct !== null ? t("counter.againLabel", { name: lastProduct.name }) : t("counter.again")
            }
            style={styles.flex1}
            onPress={handleAgain}
          />
          <Button
            title={t("scanSell.undo")}
            mIcon="undo"
            color="grey"
            outline
            size="small"
            disabled={items.length === 0}
            style={styles.flex1}
            onPress={handleUndo}
          />
        </View>
          </>
        )}

        {/* Finishing this customer */}
        <View style={styles.finishButtons}>
          <Button
            title={t("scanSell.utang")}
            cartoon="utang"
            color="purple"
            disabled={items.length === 0}
            style={styles.flex1}
            onPress={openPicker}
          />
          <Button
            title={t("scanSell.done")}
            cartoon="receipts"
            color="green"
            // Nothing in the basket = nothing to finish (like Utang next to it)
            disabled={items.length === 0}
            style={styles.flex1}
            onPress={finishCustomer}
          />
        </View>
      </View>

      {/* The receipt after "Done" (shared with Counter Mode) */}
      <ReceiptModal
        visible={receiptOpen}
        receiptId={receiptId}
        time={receiptTime}
        lines={groupItems()}
        total={total}
        startMethod="cash"
        doneLabel={t("receipt.done")}
        onDone={closeReceipt}
        onAddQr={() => router.push("/payment-qr")}
      />

      {/* "Pick": products without a barcode (the same popup as Counter Mode) */}
      <ProductPicker
        visible={productPickerOpen}
        title={t("counter.pickTitle")}
        confirmLabel={t("counter.pickConfirm")}
        onCancel={() => setProductPickerOpen(false)}
        onConfirm={handlePicked}
      />

      {/* Pick who takes these items on utang */}
      <QuickModal visible={pickerOpen} animationType="none" onClose={closePicker}>
        {(close) => (
        <Animated.View entering={FadeIn.duration(120)} style={styles.flex1}>
        <KeyboardSafe style={[styles.picker, { paddingBottom: 16 + insets.bottom }]}>
          <Text style={styles.pickerTitle}>{t("scanSell.whoseUtang", { total: formatPeso(total) })}</Text>
          <View style={styles.pickerSearch}>
            <Input
              label={t("scanSell.customerName")}
              placeholder={t("scanSell.customerNameHint")}
              value={customerSearch}
              onChangeText={setCustomerSearch}
            />
          </View>
          {nameIsNew ? (
            <Button
              title={t("scanSell.addAndPutOnUtang", { name: typedName })}
              cartoon="utang"
              color="purple"
              style={styles.addCustomer}
              onPress={() => addCustomerAndPutOnUtang(typedName)}
            />
          ) : null}
          <FlatList
            data={shownCustomers}
            keyExtractor={(customer) => customer.id.toString()}
            // Tapping a row works with the keyboard open, on the first tap
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              customers.length === 0 ? <Text style={styles.empty}>{t("scanSell.noCustomers")}</Text> : null
            }
            renderItem={({ item }) => (
              <Pressable
                style={({ pressed }) => [styles.pickerRow, pressed ? styles.pressed : null]}
                onPress={() => putOnUtang(item)}
                accessibilityRole="button"
              >
                <View style={styles.avatar}>
                  <Text style={styles.avatarLetter}>{item.name.charAt(0).toUpperCase()}</Text>
                </View>
                <Text style={styles.pickerName}>{item.name}</Text>
                {item.balance > 0 ? (
                  <Text style={styles.pickerOwes}>{t("scanSell.owes", { amount: formatPeso(item.balance) })}</Text>
                ) : null}
              </Pressable>
            )}
          />
          <Button title={t("scanSell.cancel")} color="grey" size="big" onPress={close} />
        </KeyboardSafe>
        </Animated.View>
        )}
      </QuickModal>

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
    modeRow: {
      flexDirection: "row",
      gap: 6,
      padding: 4,
      marginBottom: 10,
      borderRadius: 999,
      backgroundColor: colors.greyBg,
    },
    modeButton: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      minHeight: 40,
      borderRadius: 999,
    },
    modeButtonOn: {
      backgroundColor: colors.green,
    },
    modeIconDisc: {
      padding: 2,
      borderRadius: 999,
      backgroundColor: "rgba(255, 255, 255, 0.92)",
    },
    modeText: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    modeTextOn: {
      color: colors.white,
    },
    priceCard: {
      alignItems: "center",
      gap: 4,
      padding: 16,
      marginTop: 10,
      marginBottom: 10,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    priceTop: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      alignSelf: "stretch",
    },
    priceIcon: {
      width: 44,
      height: 44,
      borderRadius: 14,
      backgroundColor: colors.greenBg,
      alignItems: "center",
      justifyContent: "center",
    },
    priceName: {
      flex: 1,
      fontSize: font(17),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
    },
    priceStock: {
      fontSize: font(14),
      fontFamily: fonts.body,
      color: colors.textSoft,
      marginBottom: 6,
    },
    sheetCompact: {
      flex: 0,
      minHeight: 0,
    },
    sheetQuiet: {
      opacity: 0.6, // the basket is still there, but the price is the hero now
    },
    screen: {
      flex: 1,
      padding: 16,
      // paddingBottom is set in the JSX, with the safe area added
    },
    pressed: {
      opacity: 0.7,
    },
    cameraArea: {
      height: 280,
      // On a short phone (or with big text) the camera gives way, not the
      // customer card below it: it may shrink down to 120
      flexShrink: 1,
      minHeight: 120,
      borderRadius: radius.large,
      overflow: "hidden", // keeps the camera inside the round corners
      backgroundColor: colors.black,
      // No alignItems here! "center" stops the camera from stretching,
      // so it ended up 0 pixels wide (black box). See vault bug note.
    },
    pausedBox: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: colors.card,
    },
    messagePill: {
      alignSelf: "center",
      maxWidth: "100%", // never wider than the cards
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginTop: 10,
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
    messageText: {
      flexShrink: 1, // leaves room for the icon
      fontSize: font(15),
      fontFamily: fonts.label,
      textAlign: "center",
    },
    buttons: {
      flexDirection: "row",
      gap: 8,
      marginTop: 10,
    },
    finishButtons: {
      flexDirection: "row",
      gap: 8,
      marginTop: 8,
    },
    addCustomer: {
      marginBottom: 12,
    },
    scanNow: {
      marginTop: 10,
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    flex1: {
      flex: 1,
    },
    sheet: {
      flex: 1,
      // Always room for the total, one line and the 2 button rows (grows with
      // the text size), so the buttons never stick out of the card
      minHeight: font(230),
      marginTop: 12,
      padding: 14,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    sheetTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingBottom: 8,
      borderBottomWidth: 1,
      borderBottomColor: colors.dividerLight,
    },
    sheetLabel: {
      fontSize: font(13),
      color: colors.textMuted,
    },
    sheetCount: {
      fontSize: font(16),
      fontFamily: fonts.label,
      color: colors.text,
    },
    total: {
      fontSize: font(28),
      fontFamily: fonts.money,
      color: colors.green,
    },
    list: {
      flex: 1,
    },
    removeItem: {
      marginLeft: 10,
    },
    row: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: colors.dividerLight,
    },
    itemName: {
      flex: 1,
      fontSize: font(15),
      color: colors.text,
    },
    itemPrice: {
      fontSize: font(15),
      fontFamily: fonts.money,
      color: colors.text,
    },
    empty: {
      fontSize: font(15),
      color: colors.textMuted,
      textAlign: "center",
      marginTop: 16,
    },
    picker: {
      flex: 1,
      padding: 16,
      paddingTop: 48,
      backgroundColor: colors.background,
    },
    pickerTitle: {
      fontSize: font(20),
      fontFamily: fonts.title,
      color: colors.text,
      marginBottom: 12,
    },
    // The gap between the name box and the list (or the Add button)
    pickerSearch: {
      marginBottom: 12,
    },
    pickerRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      marginBottom: 8,
      ...cardShadow,
    },
    avatar: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: colors.purpleBg,
      alignItems: "center",
      justifyContent: "center",
    },
    avatarLetter: {
      fontSize: font(17),
      fontFamily: fonts.label,
      color: colors.purple,
    },
    pickerName: {
      flex: 1,
      fontSize: font(17),
      color: colors.text,
    },
    pickerOwes: {
      fontSize: font(13),
      color: colors.purple,
    },
  });
}

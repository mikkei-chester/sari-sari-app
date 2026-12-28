import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Image, Linking, Pressable, Share, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { forgetCustomer, peekCustomerScreen, rememberCustomerScreen } from "@/peek";
import QRCode from "react-native-qrcode-svg";

import {
  addPayment,
  addUtangEntry,
  Customer,
  deleteHistoryItem,
  deletePaidCustomer,
  getCustomerById,
  getSetting,
  getUtangHistory,
  HistoryItem,
  PAYMENT_METHODS,
  PaymentMethod,
  renameCustomer,
  saveReceipt,
  sell,
  undoSale,
  setCustomerPromise,
  updateCustomerDetails,
  voidReceipt,
} from "@/db";
import { addDays, promiseChoices, promiseDateLabel, promiseStatus } from "@/promise";
import { askYesNo } from "@/confirm";
import Gradient from "@/components/Gradient";
import Icon from "@/components/Icon";
import SarryIcon from "@/components/SarryIcon";
import Badge from "@/components/Badge";
import BayadReceipt, { BayadInfo } from "@/components/BayadReceipt";
import Button from "@/components/Button";
import QuickModal from "@/components/QuickModal";
import EmptyState from "@/components/EmptyState";
import Header from "@/components/Header";
import Input from "@/components/Input";
import PaymentQr from "@/components/PaymentQr";
import Money from "@/components/Money";
import { usePinGate } from "@/components/PinGate";
import ProductPicker, { PickedItem } from "@/components/ProductPicker";
import Sheet from "@/components/Sheet";
import AmountChips from "@/components/AmountChips";
import { photoUri } from "@/photos";
import { clockTime, dayAndTime } from "@/dates";
import { cardShadow, fonts, formatPeso, minTap, parsePeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { daysOld, findUnpaidEntries, isOverLimit, OLD_UTANG_DAYS, payerBadge, smsLink } from "@/utang";
import { sarryAlert } from "@/dialog";
import { askPrice, hasNoPrice } from "@/askPrice";
import { withAmount } from "@/qrph";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-10-18 14:05:00" → "Oct 18" (this year) or "Oct 18, 2025" (another year)
function dayTitle(at: string): string {
  const month = parseInt(at.slice(5, 7), 10); // "10" → 10
  const day = parseInt(at.slice(8, 10), 10);
  const year = parseInt(at.slice(0, 4), 10);
  if (year === new Date().getFullYear()) {
    return `${MONTHS[month - 1]} ${day}`;
  }
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

// The label of a payment method ("GCash"), from PAYMENT_METHODS in db.ts
function methodLabel(method: PaymentMethod): string {
  const found = PAYMENT_METHODS.find((m) => m.method === method);
  return found !== undefined ? found.label : "Cash";
}

// This file is the route "/customer/[id]": one customer's utang.
// The main action is the big "Bayad" (payment) button; "Add utang" is next to it.
// Both open a sheet. Below: the history as a timeline, newest first.
export default function CustomerScreen() {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  // Owner PIN: askPin(action) asks for the PIN first, if one is set
  const { askPin, pinModal } = usePinGate();
  // bayad=1: opened by holding the person on the Utang list (quick Bayad)
  const params = useLocalSearchParams<{ id: string; bayad?: string }>();
  const id = parseInt(params.id, 10);
  // So the Bayad sheet opens by itself only ONCE (not after every reload)
  const quickBayadDone = useRef(false);
  // True while a utang or bayad is being saved, so a double tap saves only one.
  // A ref, not state: it changes at once, without waiting for a redraw.
  const savingRef = useRef(false);
  // A wrong amount in Bayad / Add utang: why (under the box) and a shake count
  const [payError, setPayError] = useState<string | null>(null);
  const [payShake, setPayShake] = useState(0);
  const [utangError, setUtangError] = useState<string | null>(null);
  const [utangShake, setUtangShake] = useState(0);

  // This screen's last full load of this customer (name + history), or null
  // on a first visit. `useState(() => ...)`: the function runs only once.
  const [peeked] = useState(() => peekCustomerScreen(id));
  // Start from it, so the screen slides in already drawn; the real read
  // below replaces it a moment later
  const [customer, setCustomer] = useState<Customer | null>(peeked !== null ? peeked.customer : null);
  const [history, setHistory] = useState<HistoryItem[]>(peeked !== null ? peeked.history : []);
  const [loaded, setLoaded] = useState(peeked !== null);

  // Which sheet is open: "bayad", "utang" or none (null)
  const [sheet, setSheet] = useState<"bayad" | "utang" | "online" | "details" | "promise" | null>(null);
  // The promise sheet: the chosen date ("2026-10-25") and the note, as typed
  const [promiseDate, setPromiseDate] = useState("");
  const [promiseNote, setPromiseNote] = useState("");
  // The Bawas Utang receipt (after a Bayad, or a payment tapped in the history)
  const [bayadInfo, setBayadInfo] = useState<BayadInfo | null>(null);
  // The Details sheet: phone number and utang limit, as typed
  const [nameText, setNameText] = useState("");
  const [phoneText, setPhoneText] = useState("");
  const [limitText, setLimitText] = useState("");

  // The "new utang" boxes
  const [description, setDescription] = useState("");
  const [amountText, setAmountText] = useState("");
  // The "choose products" popup
  const [pickerOpen, setPickerOpen] = useState(false);
  // The Bayad boxes: how much, how (cash or GCash/Maya with a reference number)
  const [paymentText, setPaymentText] = useState("");
  const [payMethod, setPayMethod] = useState<PaymentMethod>("cash");
  const [referenceText, setReferenceText] = useState("");
  // The QR popup: the picture's file name (null = closed)
  const [qrFile, setQrFile] = useState<string | null>(null);
  // "Pay online": which wallet, my two QR pictures (file names, null = none
  // saved), and the amount to ask for
  const [onlineWallet, setOnlineWallet] = useState<"gcash" | "maya">("gcash");
  const [myQrs, setMyQrs] = useState<{ gcash: string | null; maya: string | null }>({ gcash: null, maya: null });
  // The text inside each QR picture (null = Sarry couldn't read it), to send
  // a QR WITH the amount in chat
  const [myQrTexts, setMyQrTexts] = useState<{ gcash: string | null; maya: string | null }>({
    gcash: null,
    maya: null,
  });
  // A handle on the hidden QR drawing, to save it as a picture (the library
  // gives it no exact type, so `any`: TypeScript doesn't check it)
  const chatQrRef = useRef<any>(null);
  const [onlineAmountText, setOnlineAmountText] = useState("");

  async function loadAll() {
    try {
      const found = await getCustomerById(db, id);
      setCustomer(found);
      const list = await getUtangHistory(db, id);
      setHistory(list);
      // Next time this screen opens, it can draw at once
      if (found !== null) {
        rememberCustomerScreen(found, list);
      }
    } catch (error) {
      console.log("Couldn't load customer:", error);
    }
    setLoaded(true);
  }

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [id])
  );

  // Balance = all utang − all payments (worked out from `history`, not stored)
  let totalTaken = 0;
  let totalPaid = 0;
  for (const item of history) {
    if (item.kind === "utang") {
      totalTaken = totalTaken + item.amount;
    } else {
      totalPaid = totalPaid + item.amount;
    }
  }
  // Round to centavos so 0.1 + 0.2 style float leftovers don't show as owing
  const balance = Math.round((totalTaken - totalPaid) * 100) / 100;

  // Which utang lines are still unpaid (payments pay the oldest first).
  // history is newest first, so reverse a COPY for oldest first.
  const utangOldestFirst = [...history].reverse().filter((item) => item.kind === "utang");
  const unpaid = findUnpaidEntries(utangOldestFirst, totalPaid);
  const unpaidIds = unpaid.map((entry) => entry.id);
  const unpaidSince = unpaid.length > 0 && balance > 0 ? unpaid[0].at : null;
  const owedDays = unpaidSince !== null ? daysOld(unpaidSince) : 0;
  // How they pay (owner only): history is newest first, so the first payment
  // in it is their last one
  const lastPayment = history.find((item) => item.kind === "payment");
  const badge =
    customer !== null
      ? payerBadge({
          balance: balance,
          paid: totalPaid,
          unpaidSince: unpaidSince,
          lastPaidAt: lastPayment !== undefined ? lastPayment.at : null,
          promiseDate: customer.promiseDate,
        })
      : null;

  // "today" / "yesterday" / "5 days", in the chosen language
  function daysWords(days: number): string {
    if (days <= 0) {
      return t("common.today");
    }
    if (days === 1) {
      return t("common.yesterday");
    }
    return t("common.daysCount", { count: days });
  }

  // ─── Utang ──────────────────────────────────────────────────────────

  // Over the limit? Ask first. Gives back true = go ahead.
  async function okWithLimit(adding: number): Promise<boolean> {
    if (customer === null || !isOverLimit(balance, adding, customer.utangLimit)) {
      return true;
    }
    return await askYesNo(
      t("customer.overLimitTitle"),
      t("customer.overLimitMessage", {
        name: customer.name,
        after: formatPeso(balance + adding),
        limit: formatPeso(customer.utangLimit ?? 0),
      }),
      t("customer.addAnyway"),
      t("common.cancel")
    );
  }

  // Products chosen in the popup: sell each one (stock down, sale saved),
  // then write ONE utang entry with what they took and the total
  async function handlePicked(items: PickedItem[]) {
    // A double tap on the picker's button sells only once
    if (savingRef.current) {
      return;
    }
    setPickerOpen(false);
    setSheet(null);
    // Check the limit BEFORE selling anything
    let planned = 0;
    for (const item of items) {
      planned = planned + item.product.price * item.quantity;
    }
    if (!(await okWithLimit(planned))) {
      return;
    }
    savingRef.current = true;
    const parts: string[] = [];
    const failed: string[] = [];
    const sold: { saleId: number; item: PickedItem }[] = [];
    let total = 0;
    let receiptId: number | null = null;

    try {
      for (const listItem of items) {
        // "Price later" product: ask the price first, never sell for ₱0
        let item = listItem;
        if (hasNoPrice(item.product)) {
          const ready = await askPrice(item.product);
          if (ready === null) {
            continue;
          }
          item = { ...item, product: ready };
        }
        // sell() gives back null if there wasn't enough stock
        const saleId = await sell(db, item.product, item.quantity);
        if (saleId === null) {
          failed.push(item.product.name);
          continue;
        }
        sold.push({ saleId: saleId, item: item });
        parts.push(item.quantity > 1 ? `${item.product.name} ×${item.quantity}` : item.product.name);
        total = total + item.product.price * item.quantity;
      }

      if (parts.length > 0) {
        // A receipt marked with who owes it, like Put on utang on Scan to
        // sell: voiding it removes the sales AND the utang together
        receiptId = await saveReceipt(db, sold.map((entry) => entry.saleId), "cash", id);
        // true = from a sale: these items are already counted as sales
        await addUtangEntry(db, id, parts.join(", "), Math.round(total * 100) / 100, true, receiptId);
      }
      await loadAll();

      if (failed.length > 0) {
        sarryAlert(t("customer.someNotAdded"), t("customer.notEnoughStock", { names: failed.join(", ") }));
      }
    } catch (error) {
      // All or nothing: the utang wasn't written, so the sales go too.
      // Otherwise they'd stay as cash sales nobody paid for.
      try {
        if (receiptId !== null) {
          await voidReceipt(db, receiptId); // the sales and the receipt together
        } else {
          for (const entry of sold) {
            await undoSale(db, {
              id: entry.saleId,
              productId: entry.item.product.id,
              productName: entry.item.product.name,
              quantity: entry.item.quantity,
            });
          }
        }
        await loadAll();
      } catch (undoError) {
        console.error("Couldn't take back the sales after a failed utang:", undoError);
      }
      sarryAlert(t("customer.couldntSave"), String(error));
    }
    savingRef.current = false;
  }

  async function handleAddUtang() {
    // A second tap while the sheet closes: already saved
    if (sheet !== "utang" || savingRef.current) {
      return;
    }
    const cleanDescription = description.trim();
    const amount = parsePeso(amountText);

    if (isNaN(amount) || amount <= 0) {
      // The box shakes and says why (no popup to tap away)
      setUtangError(t("customer.invalidAmountMessage"));
      setUtangShake(utangShake + 1);
      return;
    }
    if (!(await okWithLimit(amount))) {
      return;
    }

    savingRef.current = true;
    try {
      await addUtangEntry(db, id, cleanDescription, amount, false); // typed by hand
      setDescription("");
      setAmountText("");
      setSheet(null);
      await loadAll();
    } catch (error) {
      sarryAlert(t("customer.couldntSave"), String(error));
    }
    savingRef.current = false;
  }

  // ─── Bayad (payment) ────────────────────────────────────────────────

  // Quick Bayad: once the customer is loaded and owes something, open the sheet
  useEffect(() => {
    if (params.bayad === "1" && loaded && !quickBayadDone.current && balance > 0) {
      quickBayadDone.current = true;
      openBayad();
    }
  }, [loaded, balance]);

  function openBayad() {
    setPaymentText("");
    setReferenceText("");
    setPayMethod("cash");
    setSheet("bayad");
  }

  async function handlePayment() {
    // A second tap while the sheet closes: already saved
    if (sheet !== "bayad" || savingRef.current) {
      return;
    }
    const amount = parsePeso(paymentText);

    // A wrong amount: the box shakes and says why (no popup to tap away)
    if (isNaN(amount) || amount <= 0) {
      setPayError(t("customer.invalidPaymentMessage"));
      setPayShake(payShake + 1);
      return;
    }
    if (amount > balance + 0.005) {
      setPayError(t("customer.tooMuchMessage", { amount: formatPeso(balance) }));
      setPayShake(payShake + 1);
      return;
    }

    savingRef.current = true;
    try {
      const reference = referenceText.trim() === "" ? null : referenceText.trim();
      // The receipt, worked out from the numbers BEFORE this payment
      // (balance / totalTaken / totalPaid are from the last redraw)
      const after = Math.max(0, Math.round((balance - amount) * 100) / 100);
      // All paid: the promise is kept, so it's cleared (in the same save)
      const clearPromise = after < 0.005 && customer !== null && customer.promiseDate !== null;
      await addPayment(db, id, amount, payMethod, reference, clearPromise);
      setSheet(null);
      setBayadInfo({
        paymentId: null, // brand new: delete it from the history if needed
        time: whenText(new Date()),
        before: balance,
        paid: amount,
        after: after,
        percentPaid: totalTaken > 0 ? Math.min(100, ((totalPaid + amount) / totalTaken) * 100) : 100,
        methodLabel: methodLabel(payMethod),
        reference: reference,
      });
      await loadAll();
    } catch (error) {
      sarryAlert(t("customer.couldntSave"), String(error));
    }
    savingRef.current = false;
  }

  // "Oct 23, 2:05 PM"
  function whenText(date: Date): string {
    return date.toLocaleString("en-PH", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  }

  // The receipt for an OLD payment: walk the history from the oldest line,
  // keeping a running balance, until we reach that payment
  function bayadInfoFor(payment: HistoryItem): BayadInfo {
    let owed = 0;
    let taken = 0;
    let paidSoFar = 0;
    let before = 0;
    // history is newest first, so a reversed COPY is oldest first
    for (const item of [...history].reverse()) {
      if (item.kind === "utang") {
        owed = owed + item.amount;
        taken = taken + item.amount;
      } else {
        if (item.id === payment.id) {
          before = owed;
        }
        owed = owed - item.amount;
        paidSoFar = paidSoFar + item.amount;
      }
      if (item.kind === "payment" && item.id === payment.id) {
        break;
      }
    }
    return {
      paymentId: payment.id,
      // "2026-10-23 14:05:00" → a Date ("T" between date and time)
      time: whenText(new Date(payment.at.replace(" ", "T"))),
      before: Math.round(before * 100) / 100,
      paid: payment.amount,
      after: Math.max(0, Math.round(owed * 100) / 100),
      percentPaid: taken > 0 ? Math.min(100, (paidSoFar / taken) * 100) : 100,
      methodLabel: payment.method !== null ? methodLabel(payment.method) : methodLabel("cash"),
      reference: payment.reference,
    };
  }

  // Share the receipt. With a saved phone number: straight to SMS.
  async function shareBayad(info: BayadInfo) {
    if (customer === null) {
      return;
    }
    const message =
      t("bayadReceipt.shareText", {
        name: customer.name,
        paid: formatPeso(info.paid),
        method: info.methodLabel,
        time: info.time,
        before: formatPeso(info.before),
      }) +
      "\n" +
      (info.after < 0.005
        ? t("bayadReceipt.shareFullyPaid")
        : t("bayadReceipt.shareLeft", { left: formatPeso(info.after) })) +
      "\n" +
      t("bayadReceipt.shareThanks") +
      "\n" +
      t("disclaimer.utangRecord");
    try {
      if (customer.phone !== null && customer.phone !== "") {
        await Linking.openURL(smsLink(customer.phone, message));
      } else {
        await Share.share({ message: message });
      }
    } catch (error) {
      sarryAlert(t("customer.couldntShare"), String(error));
    }
  }

  // "Delete this payment" on an old payment's receipt (PIN, then asks)
  function deletePaymentFromReceipt(paymentId: number) {
    const item = history.find((h) => h.kind === "payment" && h.id === paymentId);
    setBayadInfo(null);
    if (item !== undefined) {
      askPin(() => confirmDelete(item));
    }
  }

  // Show my GCash / Maya QR full screen, for the customer to scan
  async function showQr() {
    try {
      const file = await getSetting(db, payMethod === "maya" ? "qr_maya" : "qr_gcash");
      if (file === null) {
        sarryAlert(t("customer.noQr"), t("customer.noQrMessage"));
        return;
      }
      setQrFile(file);
    } catch (error) {
      sarryAlert(t("customer.couldntOpenQr"), String(error));
    }
  }

  // ─── Pay online (GCash / Maya QR) ───────────────────────────────────
  // For when the customer pays the utang by phone: in the store (they scan
  // the QR on this screen) or from home (we send the QR in chat).

  async function openOnline() {
    try {
      const gcash = await getSetting(db, "qr_gcash");
      const maya = await getSetting(db, "qr_maya");
      setMyQrs({ gcash: gcash, maya: maya });
      setMyQrTexts({
        gcash: await getSetting(db, "qr_gcash_text"),
        maya: await getSetting(db, "qr_maya_text"),
      });
      // Start with a wallet that has a QR
      setOnlineWallet(gcash === null && maya !== null ? "maya" : "gcash");
      setOnlineAmountText(balance.toFixed(2));
      setSheet("online");
    } catch (error) {
      sarryAlert(t("customer.noQr"), String(error));
    }
  }

  const onlineQrFile = onlineWallet === "maya" ? myQrs.maya : myQrs.gcash;
  const onlineWalletName = onlineWallet === "maya" ? "Maya" : "GCash";
  const onlineTyped = parsePeso(onlineAmountText);
  const onlineAmount = !isNaN(onlineTyped) && onlineTyped > 0 ? onlineTyped : balance;

  // The QR text with the amount inside (null = Sarry couldn't read my QR)
  const onlineSavedText = onlineWallet === "maya" ? myQrTexts.maya : myQrTexts.gcash;
  const onlineQrText = onlineSavedText !== null ? withAmount(onlineSavedText, onlineAmount) : null;

  // The hidden QR drawing → a PNG file to share. toDataURL takes a callback
  // (a function it calls when the picture is ready); wrapping it in a
  // Promise lets us `await` it like the rest.
  async function saveChatQrPicture(): Promise<string | null> {
    if (chatQrRef.current === null) {
      return null;
    }
    const base64 = await new Promise<string>((resolve) => {
      chatQrRef.current.toDataURL((data: string) => resolve(data));
    });
    const file = new File(Paths.cache, "sarry-qr-" + onlineWallet + "-" + Math.round(onlineAmount * 100) + ".png");
    if (file.exists) {
      file.delete();
    }
    file.create();
    file.write(base64, { encoding: "base64" });
    return file.uri;
  }

  // Send the QR to Messenger / Viber / SMS (the phone's share menu): WITH the
  // amount inside when Sarry can, else my plain QR picture
  async function sendQrInChat() {
    if (onlineQrFile === null) {
      return;
    }
    try {
      if (onlineQrText !== null) {
        const pictureUri = await saveChatQrPicture();
        if (pictureUri !== null) {
          await Sharing.shareAsync(pictureUri, { mimeType: "image/png", dialogTitle: t("customer.sendQr") });
          return;
        }
      }
      await Sharing.shareAsync(photoUri(onlineQrFile), {
        mimeType: "image/jpeg",
        dialogTitle: t("customer.sendQr"),
      });
    } catch (error) {
      sarryAlert(t("customer.couldntShare"), String(error));
    }
  }

  // Send a short text with the amount and what to do
  async function sendOnlineMessage() {
    if (customer === null) {
      return;
    }
    try {
      await Share.share({
        message: t("customer.onlineMessage", {
          name: customer.name,
          amount: formatPeso(onlineAmount),
          wallet: onlineWalletName,
        }),
      });
    } catch (error) {
      sarryAlert(t("customer.couldntShare"), String(error));
    }
  }

  // My QR, big. It shows payMethod's wallet and the Bayad amount, so both are
  // set first (the small QR and the Show big button both come here)
  function showBigQr() {
    setPayMethod(onlineWallet);
    setPaymentText(onlineAmount.toFixed(2));
    setQrFile(onlineQrFile);
  }

  // They paid: open Bayad already filled in (wallet + amount); they only
  // type the reference number from their receipt
  function recordOnline() {
    setPayMethod(onlineWallet);
    setPaymentText(onlineAmount.toFixed(2));
    setReferenceText("");
    setSheet("bayad");
  }

  // ─── History ────────────────────────────────────────────────────────

  // Tap a history row → ask first, then delete it
  function confirmDelete(item: HistoryItem) {
    const details = { amount: formatPeso(item.amount), date: dayAndTime(item.at) };
    // Utang from a sale: the sale has to go too, or the report counts it as cash
    let message = t("customer.deleteMessage", details);
    if (item.fromSale && item.receiptId !== null) {
      message = t("customer.deleteFromReceipt", details);
    } else if (item.fromSale) {
      message = t("customer.deleteFromOldSale", details);
    }
    // Removing utang they already partly paid: they'd have paid too much
    const after = balance - item.amount;
    if (item.kind !== "payment" && after < 0 && customer !== null) {
      message = message + "\n\n" + t("utang.creditWarning", { name: customer.name, amount: formatPeso(-after) });
    }
    sarryAlert(
      item.kind === "payment" ? t("customer.deleteTitleBayad") : t("customer.deleteTitleUtang"),
      message,
      [
        { text: t("common.cancel"), style: "cancel" },
        { text: t("common.delete"), style: "destructive", onPress: () => handleDelete(item) },
      ]
    );
  }

  async function handleDelete(item: HistoryItem) {
    try {
      if (item.fromSale && item.receiptId !== null) {
        // Removes the sales (stock back) and this utang together
        await voidReceipt(db, item.receiptId);
      } else {
        await deleteHistoryItem(db, item.kind, item.id);
      }
      await loadAll(); // the balance is worked out again from the new history
    } catch (error) {
      sarryAlert(t("common.couldntDelete"), String(error));
    }
  }

  // Send the customer a text with what they owe and their recent history
  async function handleShareStatement() {
    if (customer === null) {
      return;
    }

    // The newest 10 lines (history is already newest first).
    // .slice(0, 10) = items 0 to 9.
    const recent = history.slice(0, 10).map((item) => {
      // "2026-10-18 14:05:00" → "10-18" (month-day)
      const day = item.at.slice(5, 10);
      if (item.kind === "payment") {
        return `${day}  Bayad  −${formatPeso(item.amount)}`;
      }
      const what = item.description !== "" ? item.description : "Utang";
      return `${day}  ${what}  ${formatPeso(item.amount)}`;
    });

    // "\n" = a new line inside the text
    // Ends with the "not an official receipt" line (Sarry isn't a BIR POS)
    const message =
      `${t("customer.summaryHello", { name: customer.name })}\n` +
      `${t("customer.summaryOwes", { amount: formatPeso(balance) })}\n\n` +
      `${t("customer.summaryRecent")}\n${recent.join("\n")}\n\n` +
      `Salamat po!\n` +
      t("disclaimer.utangRecord");

    try {
      // With a saved number: straight to the SMS app. Without: the share menu.
      if (customer.phone !== null && customer.phone !== "") {
        await Linking.openURL(smsLink(customer.phone, message));
      } else {
        await Share.share({ message: message });
      }
    } catch (error) {
      sarryAlert(t("common.couldntShare"), String(error));
    }
  }

  // ─── Details (phone, limit) ─────────────────────────────────────────

  // ─── Promise to pay ─────────────────────────────────────────────────

  function openPromise() {
    if (customer === null) {
      return;
    }
    // Start from the saved promise, or tomorrow
    setPromiseDate(customer.promiseDate ?? promiseChoices()[0].date);
    setPromiseNote(customer.promiseNote ?? "");
    setSheet("promise");
  }

  async function savePromise(clear: boolean) {
    try {
      const note = promiseNote.trim();
      await setCustomerPromise(db, id, clear ? null : promiseDate, clear || note === "" ? null : note);
      setSheet(null);
      await loadAll();
    } catch (error) {
      sarryAlert(t("customer.couldntSave"), String(error));
    }
  }

  function openDetails() {
    if (customer === null) {
      return;
    }
    setNameText(customer.name);
    setPhoneText(customer.phone ?? "");
    setLimitText(customer.utangLimit !== null ? String(customer.utangLimit) : "");
    setSheet("details");
  }

  async function saveDetails() {
    const name = nameText.trim();
    const phone = phoneText.trim();
    const limit = parsePeso(limitText);
    if (name === "") {
      sarryAlert(t("customer.nameMissing"));
      return;
    }
    try {
      if (customer !== null && name !== customer.name) {
        await renameCustomer(db, id, name);
      }
      await updateCustomerDetails(
        db,
        id,
        phone === "" ? null : phone,
        // empty, 0 or not a number → no limit
        isNaN(limit) || limit <= 0 ? null : limit
      );
      setSheet(null);
      await loadAll();
    } catch (error) {
      // Just the message ("... is already on the list."), no "Error:" in front
      const message = error instanceof Error ? error.message : String(error);
      sarryAlert(t("customer.couldntSave"), message);
    }
  }

  // "Delete this customer" (in Details): only when they paid everything.
  // The sheet closes first, so the PIN and the question aren't under it.
  function askDelete() {
    if (customer === null) {
      return;
    }
    if (balance !== 0) {
      sarryAlert(t("customer.cantDeleteTitle"), t("customer.cantDeleteText", { name: customer.name }));
      return;
    }
    const name = customer.name;
    setSheet(null);
    askPin(() =>
      sarryAlert(t("customer.deleteTitle", { name: name }), t("customer.deleteText"), [
        { text: t("common.cancel"), style: "cancel" },
        { text: t("customer.deleteYes"), style: "destructive", onPress: deleteCustomer },
      ])
    );
  }

  async function deleteCustomer() {
    try {
      await deletePaidCustomer(db, id);
      forgetCustomer(id);
      router.back();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      sarryAlert(t("customer.couldntDelete"), message);
    }
  }

  if (!loaded) {
    return null;
  }

  if (customer === null) {
    return (
      <View style={styles.screen}>
        <EmptyState icon="person-outline" title={t("customer.notFound")} />
      </View>
    );
  }

  // The amount on the QR screen: what's typed, or the whole balance
  const typedAmount = parsePeso(paymentText);
  const qrAmount = paymentText.trim() !== "" && !isNaN(typedAmount) ? typedAmount : balance;

  return (
    // First visit (nothing peeked): the whole screen fades in once, instead
    // of popping in after an empty slide. Later visits draw at once.
    <Animated.View entering={peeked === null ? FadeIn.duration(200) : undefined} style={styles.screen}>
      <Stack.Screen options={{ title: customer.name }} />

      <FlatList
        data={history}
        // Utang 3 and payment 3 are different rows, so the key needs the kind too
        keyExtractor={(item) => `${item.kind}-${item.id}`}
        contentContainerStyle={styles.content}
        // Everything above the history scrolls with it
        ListHeaderComponent={
          <View>
            {/* Balance card: purple while they owe, green when all paid.
                Below 0 = they paid extra (credit): shown as credit, not "−₱50" */}
            <Gradient tone={balance > 0 ? "purple" : "green"} style={styles.balanceCard}>
              <Text style={styles.balanceLabel}>
                {balance > 0 ? t("customer.stillOwes") : balance < 0 ? t("utang.credit") : t("customer.allPaid")}
              </Text>
              <Money value={Math.abs(balance)} size={30} color={colors.white} countUp smallCents rememberAs={"customer-" + id} />
              {balance < 0 ? <Text style={styles.balanceSub}>{t("utang.creditHint")}</Text> : null}
              {/* Nothing taken yet: "took ₱0 · paid ₱0" says nothing, so it's left out */}
              {totalTaken > 0 ? (
                <Text style={styles.balanceSub}>
                  {t("customer.tookPaid", { took: formatPeso(totalTaken), paid: formatPeso(totalPaid) })}
                </Text>
              ) : null}
              {unpaidSince !== null ? (
                <Text style={[styles.balanceSince, owedDays > OLD_UTANG_DAYS ? styles.balanceSinceOld : null]}>
                  {/* today / yesterday: no date (it would only repeat the word) */}
                  {owedDays <= 1
                    ? t("customer.owingSinceRecent", { days: daysWords(owedDays) })
                    : t("customer.owingSince", { date: dayTitle(unpaidSince), days: daysWords(owedDays) })}
                </Text>
              ) : null}
              {/* How they pay (owner only): Good payer / Slow / Promise missed */}
              {badge !== null ? (
                <Text style={styles.payerBadge}>
                  {badge === "good" ? t("utang.badgeGood") : badge === "slow" ? t("utang.badgeSlow") : t("utang.badgeMissed")}
                </Text>
              ) : null}
              {history.length > 0 ? (
                <Pressable
                  style={styles.shareButton}
                  onPress={handleShareStatement}
                  accessibilityRole="button"
                  accessibilityLabel={t("customer.shareStatement")}
                >
                  <Icon name="share" size={font(16)} color={colors.white} />
                  <Text style={styles.shareButtonText}>{t("customer.shareStatement")}</Text>
                </Pressable>
              ) : null}
            </Gradient>

            {/* Bayad is THE main action: its own full-width button. Under it,
                Pay online (QR) and Add utang side by side, with room to breathe.
                Without a balance, only Add utang (filled). */}
            {balance > 0 ? (
              <Button
                title={t("customer.bayadShort")}
                cartoon="cash"
                color="green"
                size="big"
                onPress={openBayad}
              />
            ) : null}
            <View style={[styles.actionRow, balance > 0 ? styles.gapTop : null]}>
              {balance > 0 ? (
                <Button
                  title={t("customer.payOnline")}
                  cartoon="qr"
                  color="blue"
                  outline
                  style={styles.flex1}
                  onPress={openOnline}
                />
              ) : null}
              <Button
                title={t("customer.utangShort")}
                mIcon="add"
                color="purple"
                outline={balance > 0}
                style={styles.flex1}
                onPress={() => setSheet("utang")}
              />
            </View>

            {/* Promise to pay (only while they owe): tap to set / change */}
            {balance > 0 ? (
              <Pressable
                style={({ pressed }) => [styles.detailsRow, pressed ? styles.detailsPressed : null]}
                onPress={openPromise}
                accessibilityRole="button"
              >
                <Icon
                  name="event"
                  size={font(16)}
                  color={
                    customer.promiseDate !== null && promiseStatus(customer.promiseDate) === "missed"
                      ? colors.red
                      : colors.purple
                  }
                />
                <Text
                  style={[
                    styles.detailsText,
                    styles.flex1,
                    customer.promiseDate !== null && promiseStatus(customer.promiseDate) === "missed"
                      ? { color: colors.red }
                      : null,
                  ]}
                  numberOfLines={1}
                >
                  {customer.promiseDate === null
                    ? t("promise.setOne")
                    : promiseStatus(customer.promiseDate) === "missed"
                      ? t("promise.missed", { date: promiseDateLabel(customer.promiseDate) })
                      : promiseStatus(customer.promiseDate) === "today"
                        ? t("promise.today")
                        : t("promise.on", { date: promiseDateLabel(customer.promiseDate) })}
                  {customer.promiseNote !== null ? ` · ${customer.promiseNote}` : ""}
                </Text>
                <Text style={styles.detailsEdit}>{t("customer.edit")} ›</Text>
              </Pressable>
            ) : null}

            {/* Phone + utang limit: tap to edit */}
            <Pressable
              style={({ pressed }) => [styles.detailsRow, pressed ? styles.detailsPressed : null]}
              onPress={openDetails}
              accessibilityRole="button"
              accessibilityLabel={t("customer.details")}
            >
              {/* Side by side; the limit goes to a second line when the text
                  is too big for both (flexWrap) */}
              <View style={styles.detailsItems}>
                <View style={styles.detailsItem}>
                  <Icon name="phone" size={font(16)} color={colors.textSoft} />
                  <Text style={styles.detailsText} numberOfLines={1}>
                    {customer.phone !== null ? customer.phone : t("customer.addPhone")}
                  </Text>
                </View>
                <View style={styles.detailsItem}>
                  <Icon name="shield" size={font(16)} color={colors.textSoft} />
                  <Text
                    style={[
                      styles.detailsText,
                      isOverLimit(balance, 0, customer.utangLimit) ? { color: colors.red } : null,
                    ]}
                    numberOfLines={1}
                  >
                    {customer.utangLimit !== null
                      ? t("customer.limitShort", { limit: formatPeso(customer.utangLimit) })
                      : t("customer.noLimit")}
                  </Text>
                </View>
              </View>
              <Text style={styles.detailsEdit}>{t("customer.edit")} ›</Text>
            </Pressable>

            <Header title={t("customer.history")} />
            {history.length > 0 ? (
              <Text style={styles.hint}>{t("customer.tapToDelete")}</Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <EmptyState icon="time-outline" title={t("customer.noUtang")} message={t("customer.noUtangMessage")} />
        }
        renderItem={({ item, index }) => {
          const isPayment = item.kind === "payment";
          // A day title above the first line of each day
          const previous = index > 0 ? history[index - 1] : null;
          const newDay = previous === null || previous.at.slice(0, 10) !== item.at.slice(0, 10);
          const isLast = index === history.length - 1;
          // Still-unpaid utang older than 30 days gets a red mark
          const isUnpaid = !isPayment && unpaidIds.includes(item.id) && balance > 0;
          const isOld = isUnpaid && daysOld(item.at) > OLD_UTANG_DAYS;

          let text = t("customer.bayad");
          if (!isPayment) {
            text = item.description !== "" ? item.description : t("customer.utang");
          }

          return (
            <View>
              {newDay ? <Text style={styles.dayTitle}>{dayTitle(item.at)}</Text> : null}
              {/* Tap a payment = its receipt (Delete is in there); tap an
                  utang line = delete it (asks first, and the PIN if one is set) */}
              <Pressable
                style={({ pressed }) => [styles.timelineRow, pressed ? styles.pressed : null]}
                onPress={() => (isPayment ? setBayadInfo(bayadInfoFor(item)) : askPin(() => confirmDelete(item)))}
                accessibilityRole="button"
                accessibilityLabel={`${text}, ${formatPeso(item.amount)}, ${dayAndTime(item.at)}`}
              >
                {/* The timeline: a dot, and a line down to the next one */}
                <View style={styles.rail}>
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: isPayment ? colors.green : isOld ? colors.red : colors.purple },
                    ]}
                  >
                    <Icon name={isPayment ? "arrow-downward" : "arrow-upward"} size={font(14)} color={colors.white} />
                  </View>
                  {!isLast ? <View style={styles.railLine} /> : null}
                </View>

                <View style={[styles.entry, isOld ? styles.entryOld : null]}>
                  <View style={styles.entryTop}>
                    <Text style={[styles.description, isPayment ? styles.descriptionPaid : null]} numberOfLines={3}>
                      {text}
                    </Text>
                    <Text style={[styles.amount, { color: isPayment ? colors.green : colors.text }]}>
                      {isPayment ? "−" : ""}
                      {formatPeso(item.amount)}
                    </Text>
                  </View>
                  <View style={styles.entryBottom}>
                    {/* "2:05 PM" (12-hour) */}
                    <Text style={styles.time}>{clockTime(item.at)}</Text>
                    {isPayment && item.method !== null ? (
                      <Badge text={methodLabel(item.method)} tone={item.method === "cash" ? "green" : "blue"} />
                    ) : null}
                    {isPayment && item.reference !== null ? (
                      <Text style={styles.time}>{t("customer.ref", { reference: item.reference })}</Text>
                    ) : null}
                    {isOld ? <Badge text={t("customer.oldUnpaid", { days: OLD_UTANG_DAYS })} tone="red" /> : null}
                  </View>
                </View>
              </Pressable>
            </View>
          );
        }}
      />

      {/* Bayad: how much and how */}
      <Sheet visible={sheet === "bayad"} title={t("customer.bayadButton")} onClose={() => setSheet(null)} scroll>
        <Text style={styles.sheetOwes}>{t("customer.owes", { amount: formatPeso(balance) })}</Text>
        {/* How are they paying? */}
        <View style={styles.methodRow}>
          {PAYMENT_METHODS.map((m) => (
            <Pressable
              key={m.method}
              style={[styles.methodChip, payMethod === m.method ? styles.methodChipOn : null]}
              onPress={() => setPayMethod(m.method)}
              accessibilityRole="button"
              accessibilityState={{ selected: payMethod === m.method }}
            >
              <Text style={[styles.methodText, payMethod === m.method ? styles.methodTextOn : null]}>
                {m.label}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.amountRow}>
          <Input
            label={t("customer.amountPaid")}
            prefix="₱"
            placeholder="0.00"
            keyboardType="decimal-pad"
            value={paymentText}
            onChangeText={(text) => {
              setPaymentText(text);
              setPayError(null); // typing again clears the reason
            }}
            shake={payShake}
            error={payError}
            containerStyle={styles.flex1}
          />
          <Button
            title={t("customer.all")}
            color="green"
            outline
            style={styles.allButton}
            accessibilityLabel={t("customer.payWhole")}
            onPress={() => setPaymentText(balance.toFixed(2))}
          />
        </View>
        {/* One tap for a common amount (only ones up to what they owe) */}
        <AmountChips
          amounts={[20, 50, 100, 500].filter((amount) => amount <= balance)}
          value={paymentText}
          onPick={(amount) => {
            setPaymentText(String(amount));
            setPayError(null);
          }}
        />
        {/* GCash / Maya: show my QR, then write down their reference number */}
        {payMethod !== "cash" ? (
          <View style={styles.qrRow}>
            <Button title={t("customer.showQr")} cartoon="qr" color="blue" outline onPress={showQr} />
            <Input
              placeholder={t("customer.referenceNo")}
              keyboardType="number-pad"
              value={referenceText}
              onChangeText={setReferenceText}
              accessibilityLabel={t("customer.referenceNo")}
              containerStyle={[styles.flex1, styles.gapLeft]}
            />
          </View>
        ) : null}
        <Button
          title={t("customer.saveBayad")}
          mIcon="check"
          color="green"
          size="big"
          style={styles.gapTop}
          onPress={handlePayment}
        />
      </Sheet>

      {/* Pay online: my GCash / Maya QR, show it or send it in chat */}
      <Sheet visible={sheet === "online"} title={t("customer.payOnlineTitle")} onClose={() => setSheet(null)} scroll>
        {/* Hidden: the QR with the amount, big and with a white border, only
            to be saved as a picture for Send QR in chat */}
        {onlineQrText !== null ? (
          <View style={styles.hiddenQr} pointerEvents="none">
            <QRCode
              value={onlineQrText}
              size={600}
              quietZone={40}
              backgroundColor="#FFFFFF"
              color="#000000"
              getRef={(svg) => {
                chatQrRef.current = svg;
              }}
            />
          </View>
        ) : null}
        {myQrs.gcash === null && myQrs.maya === null ? (
          <View style={styles.noQrBox}>
            <SarryIcon name="qr" size={font(44)} />
            <Text style={styles.noQrTitle}>{t("customer.noQrYet")}</Text>
            <Text style={styles.noQrText}>{t("customer.noQrYetMessage")}</Text>
            <Button
              title={t("customer.addMyQr")}
              cartoon="qr"
              color="blue"
              onPress={() => {
                setSheet(null);
                router.push("/payment-qr");
              }}
            />
          </View>
        ) : (
          <>
            <Text style={styles.onlineHint}>{t("customer.payOnlineHint")}</Text>
            {/* Which wallet (only the ones with a saved QR can be picked) */}
            <View style={styles.methodRow}>
              {(["gcash", "maya"] as const).map((wallet) => {
                const hasQr = wallet === "maya" ? myQrs.maya !== null : myQrs.gcash !== null;
                const chosen = onlineWallet === wallet;
                return (
                  <Pressable
                    key={wallet}
                    disabled={!hasQr}
                    style={[styles.methodChip, chosen ? styles.methodChipOn : null, !hasQr ? styles.disabledChip : null]}
                    onPress={() => setOnlineWallet(wallet)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: chosen, disabled: !hasQr }}
                  >
                    <Text style={[styles.methodText, chosen ? styles.methodTextOn : null]}>
                      {wallet === "maya" ? "Maya" : "GCash"}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.onlineRow}>
              {onlineQrFile !== null ? (
                <Pressable onPress={showBigQr} accessibilityRole="button" accessibilityLabel={t("customer.showBig")}>
                  <Image source={{ uri: photoUri(onlineQrFile) }} style={styles.onlineQr} resizeMode="contain" />
                </Pressable>
              ) : null}
              <View style={styles.flex1}>
                <Input
                  label={t("customer.amountToPay")}
                  prefix="₱"
                  keyboardType="decimal-pad"
                  value={onlineAmountText}
                  onChangeText={setOnlineAmountText}
                />
                <Button
                  title={t("customer.showBig")}
                  mIcon="fullscreen"
                  color="blue"
                  outline
                  size="small"
                  style={styles.gapTop}
                  onPress={showBigQr}
                />
              </View>
            </View>
            <View style={styles.actionRow}>
              <Button title={t("customer.sendQr")} mIcon="send" color="blue" outline style={styles.flex1} onPress={sendQrInChat} />
              <Button title={t("customer.sendMessage")} cartoon="remind" color="blue" outline style={styles.flex1} onPress={sendOnlineMessage} />
            </View>
            <Button title={t("customer.theyPaid")} mIcon="check-circle" color="green" size="big" style={styles.gapTop} onPress={recordOnline} />
          </>
        )}
      </Sheet>

      {/* Add utang: choose products, or type it in */}
      <Sheet visible={sheet === "promise"} title={t("promise.title")} onClose={() => setSheet(null)}>
        {/* Quick choices: tomorrow, Friday, the 15th, the 30th, next week */}
        <View style={styles.promiseChips}>
          {promiseChoices().map((choice) => (
            <Pressable
              key={choice.labelKey}
              style={[styles.promiseChip, promiseDate === choice.date ? styles.promiseChipOn : null]}
              onPress={() => setPromiseDate(choice.date)}
              accessibilityRole="button"
              accessibilityState={{ selected: promiseDate === choice.date }}
            >
              <Text style={[styles.promiseChipText, promiseDate === choice.date ? styles.promiseChipTextOn : null]}>
                {t(choice.labelKey)}
              </Text>
            </Pressable>
          ))}
        </View>
        {/* Or move the date a day at a time */}
        <View style={styles.promiseDateRow}>
          <Button title="−1" color="grey" outline size="small" onPress={() => setPromiseDate(addDays(promiseDate, -1))} />
          <Text style={styles.promiseDateText}>{promiseDate !== "" ? promiseDateLabel(promiseDate) : ""}</Text>
          <Button title="+1" color="grey" outline size="small" onPress={() => setPromiseDate(addDays(promiseDate, 1))} />
        </View>
        <Input
          label={t("promise.note")}
          placeholder={t("promise.notePlaceholder")}
          value={promiseNote}
          onChangeText={setPromiseNote}
        />
        <Button title={t("promise.save")} color="purple" size="big" onPress={() => savePromise(false)} />
        {customer.promiseDate !== null ? (
          <Button
            title={t("promise.clear")}
            color="grey"
            outline
            style={styles.promiseClear}
            onPress={() => savePromise(true)}
          />
        ) : null}
      </Sheet>

      <Sheet visible={sheet === "details"} title={t("customer.details")} onClose={() => setSheet(null)} scroll>
        <Input label={t("customer.nameLabel")} value={nameText} onChangeText={setNameText} autoCapitalize="words" />
        <Input
          label={t("customer.phone")}
          placeholder="09171234567"
          keyboardType="phone-pad"
          value={phoneText}
          onChangeText={setPhoneText}
        />
        <Text style={styles.hint}>{t("customer.phoneHint")}</Text>
        <Input
          label={t("customer.limit")}
          prefix="₱"
          placeholder="500"
          keyboardType="number-pad"
          value={limitText}
          onChangeText={setLimitText}
        />
        <Text style={styles.hint}>{t("customer.limitHint")}</Text>
        <Button title={t("customer.saveDetails")} color="green" size="big" onPress={saveDetails} />
        {/* A quiet red link, away from Save */}
        <Pressable style={styles.deleteLink} onPress={askDelete} hitSlop={8} accessibilityRole="button">
          <Text style={styles.deleteText}>{t("customer.deleteLink")}</Text>
        </Pressable>
      </Sheet>

      <Sheet visible={sheet === "utang"} title={t("customer.addUtang")} onClose={() => setSheet(null)} scroll>
        <Button
          title={t("customer.chooseProducts")}
          cartoon="catalogue"
          color="purple"
          size="big"
          onPress={() => setPickerOpen(true)}
        />
        <Text style={styles.orText}>{t("customer.orTypeIt")}</Text>
        <Input
          label={t("customer.whatDidTheyTake")}
          placeholder={t("customer.whatPlaceholder")}
          value={description}
          onChangeText={setDescription}
          containerStyle={styles.gapBottom}
        />
        <Input
          label={t("customer.amount")}
          prefix="₱"
          placeholder="0.00"
          keyboardType="decimal-pad"
          value={amountText}
          onChangeText={(text) => {
            setAmountText(text);
            setUtangError(null);
          }}
          shake={utangShake}
          error={utangError}
          containerStyle={styles.gapBottom}
        />
        <Button title={t("customer.saveUtang")} mIcon="add" color="purple" outline onPress={handleAddUtang} />
      </Sheet>

      {/* The Bawas Utang receipt */}
      <BayadReceipt
        info={bayadInfo}
        customerName={customer.name}
        onShare={shareBayad}
        onDelete={deletePaymentFromReceipt}
        onClose={() => setBayadInfo(null)}
      />

      {/* My QR, big, for the customer to scan */}
      <QuickModal visible={qrFile !== null} animationType="fade" onClose={() => setQrFile(null)}>
        {(close) => (
        <View style={styles.qrScreen}>
          <Text style={styles.qrTitle}>{t("customer.scanToPay", { wallet: payMethod === "maya" ? "Maya" : "GCash" })}</Text>
          <Text style={styles.qrAmount}>{formatPeso(qrAmount)}</Text>
          {qrFile !== null ? (
            // With the amount inside the QR (or my plain QR picture)
            <PaymentQr
              wallet={payMethod === "maya" ? "maya" : "gcash"}
              amount={qrAmount}
              size={260}
              emptyText={t("customer.noQr")}
            />
          ) : null}
          <Text style={styles.qrHint}>{t("customer.qrHint")}</Text>
          <Button title={t("common.done")} color="green" size="big" style={styles.qrDone} onPress={close} />
        </View>
        )}
      </QuickModal>

      <ProductPicker
        accent="purple"
        visible={pickerOpen}
        title={t("customer.whatDidTake", { name: customer.name })}
        confirmLabel={t("customer.putOnUtang")}
        onCancel={() => setPickerOpen(false)}
        onConfirm={handlePicked}
      />
      {pinModal}
    </Animated.View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    deleteLink: {
      alignSelf: "center",
      justifyContent: "center",
      minHeight: 48,
      marginTop: 12,
    },
    deleteText: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.red,
    },
    hiddenQr: {
      position: "absolute", // drawn off the screen, never seen
      left: -10000,
      top: 0,
    },
    promiseChips: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginBottom: 14,
    },
    promiseChip: {
      paddingVertical: 8,
      paddingHorizontal: 14,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
    },
    promiseChipOn: {
      backgroundColor: colors.purple,
      borderColor: colors.purple,
    },
    promiseChipText: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.text,
    },
    promiseChipTextOn: {
      color: colors.white,
    },
    promiseDateRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      marginBottom: 14,
    },
    promiseDateText: {
      flex: 1,
      textAlign: "center",
      fontSize: font(18),
      fontFamily: fonts.title,
      color: colors.purple,
    },
    promiseClear: {
      marginTop: 8,
    },
    detailsRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginTop: 10,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
    },
    detailsItems: {
      flex: 1,
      flexDirection: "row",
      flexWrap: "wrap",
      columnGap: 6,
      rowGap: 8,
    },
    // One icon + its text: they stay together
    detailsItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      maxWidth: "100%",
    },
    detailsPressed: {
      opacity: 0.7,
    },
    detailsText: {
      flexShrink: 1,
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.text,
      marginRight: 6,
    },
    detailsEdit: {
      marginLeft: "auto",
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.purple, // the utang color (blue was only used here)
    },
    screen: {
      flex: 1,
    },
    content: {
      padding: 16,
      paddingBottom: 40,
    },
    pressed: {
      opacity: 0.7,
    },
    flex1: {
      flex: 1,
    },
    gapLeft: {
      marginLeft: 8,
    },
    gapTop: {
      marginTop: 10,
    },
    actionRow: {
      flexDirection: "row",
      gap: 8,
      marginTop: 2,
    },
    onlineHint: {
      fontSize: font(13),
      color: colors.textSoft,
      marginBottom: 10,
    },
    onlineRow: {
      flexDirection: "row",
      gap: 12,
      alignItems: "flex-start",
      marginBottom: 12,
    },
    onlineQr: {
      width: 132,
      height: 132,
      borderRadius: radius.medium,
      backgroundColor: colors.white, // QR codes need a white background to scan
    },
    disabledChip: {
      opacity: 0.4,
    },
    noQrBox: {
      alignItems: "center",
      gap: 8,
      paddingVertical: 16,
    },
    noQrTitle: {
      fontSize: font(16),
      fontFamily: fonts.label,
      color: colors.text,
    },
    noQrText: {
      fontSize: font(13),
      color: colors.textMuted,
      textAlign: "center",
      marginBottom: 6,
    },
    gapBottom: {
      marginBottom: 10,
    },
    balanceCard: {
      padding: 16,
      borderRadius: radius.large,
      marginBottom: 12,
      ...cardShadow,
    },
    balanceLabel: {
      fontSize: font(12),
      fontFamily: fonts.label,
      letterSpacing: 0.8,
      textTransform: "uppercase",
      color: colors.white,
      opacity: 0.9,
    },
    balanceSub: {
      fontSize: font(14),
      color: colors.white,
      opacity: 0.9,
    },
    // A light pill on the purple / green balance card
    payerBadge: {
      alignSelf: "flex-start",
      marginTop: 8,
      paddingVertical: 3,
      paddingHorizontal: 10,
      borderRadius: 999,
      overflow: "hidden",
      backgroundColor: "rgba(255, 255, 255, 0.2)",
      color: colors.white,
      fontSize: font(12),
      fontFamily: fonts.label,
    },
    balanceSince: {
      fontSize: font(14),
      color: colors.white,
      marginTop: 6,
    },
    balanceSinceOld: {
      fontFamily: fonts.label,
      color: colors.yellow,
    },
    shareButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      alignSelf: "flex-start", // only as wide as its content
      minHeight: 40,
      marginTop: 12,
      paddingHorizontal: 14,
      borderRadius: 999,
      backgroundColor: "rgba(255, 255, 255, 0.2)", // white, mostly see-through
    },
    shareButtonText: {
      fontSize: font(14),
      color: colors.white,
      fontFamily: fonts.label,
    },
    hint: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginBottom: 6,
      marginLeft: 4,
    },
    dayTitle: {
      fontSize: font(12),
      fontFamily: fonts.label,
      letterSpacing: 0.6,
      textTransform: "uppercase",
      color: colors.textSoft,
      marginTop: 8,
      marginBottom: 6,
      marginLeft: 4,
    },
    timelineRow: {
      flexDirection: "row",
    },
    rail: {
      width: 36,
      alignItems: "center",
    },
    dot: {
      width: 24,
      height: 24,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 10,
    },
    railLine: {
      flex: 1, // stretches down to the next line
      width: 2,
      backgroundColor: colors.divider,
      marginTop: 2,
    },
    entry: {
      flex: 1,
      paddingVertical: 9,
      paddingHorizontal: 12,
      borderRadius: radius.medium,
      borderWidth: 1.5,
      borderColor: colors.card, // invisible; red for old unpaid utang
      backgroundColor: colors.card,
      marginBottom: 8,
      marginLeft: 4,
      ...cardShadow,
    },
    entryOld: {
      borderColor: colors.red,
    },
    entryTop: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 8,
    },
    entryBottom: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      gap: 8,
      marginTop: 4,
    },
    description: {
      flex: 1,
      fontSize: font(14),
      fontFamily: fonts.body,
      color: colors.text,
    },
    descriptionPaid: {
      fontFamily: fonts.label,
      color: colors.green,
    },
    amount: {
      fontSize: font(15),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
    },
    time: {
      fontSize: font(11),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
    sheetOwes: {
      fontSize: font(16),
      fontFamily: fonts.money,
      color: colors.purple,
      marginBottom: 10,
    },
    methodRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 12,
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
    amountRow: {
      flexDirection: "row",
      alignItems: "flex-end",
    },
    allButton: {
      marginLeft: 8,
    },
    qrRow: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 10,
    },
    orText: {
      fontSize: font(14),
      color: colors.textMuted,
      textAlign: "center",
      marginVertical: 10,
    },
    qrScreen: {
      flex: 1,
      padding: 20,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.card,
    },
    qrTitle: {
      fontSize: font(18),
      fontFamily: fonts.title,
      color: colors.text,
    },
    qrAmount: {
      fontSize: font(34),
      fontFamily: fonts.money,
      color: colors.green,
      marginVertical: 8,
    },
    qrHint: {
      fontSize: font(14),
      color: colors.textMuted,
      textAlign: "center",
      marginTop: 12,
    },
    qrDone: {
      alignSelf: "stretch",
      marginTop: 16,
    },
  });
}

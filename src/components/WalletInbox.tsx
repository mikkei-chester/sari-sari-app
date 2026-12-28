import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppState, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import Button from "@/components/Button";
import SarryIcon from "@/components/SarryIcon";
import { ServicePrefill } from "@/components/ServiceSheet";
import { changeReceiptMethod, getReceipts, getSetting, receiptNumber, setPaymentSeen, setSetting } from "@/db";
import { keyTap } from "@/feedback";
import { cardShadow, fonts, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import {
  hasWalletAccess,
  onWalletNote,
  openWalletAccessSettings,
  takeWalletNotes,
  walletWatchAvailable,
  WalletNote,
} from "@/walletWatch";

// Home's GCash helper card (src/walletWatch.ts):
//   - Not allowed yet: ONE card asking to turn it on (Not now hides it;
//     Settings → GCash helper turns it on later).
//   - Allowed: each GCash / Maya notification becomes a card with the right
//     one-tap answer:
//       received → Cash-out (opens GCash & load filled in) or A sale (the
//                  cash receipt with the same total from the last 30 minutes
//                  becomes paid by GCash / Maya)
//       sent → Cash-in        load → Load
//     "Not for the store" drops it (personal money stays personal).
// Nothing shows in Expo Go (no native part there).

type WalletInboxProps = {
  openService: (prefill: ServicePrefill) => void;
  onMessage: (message: string, tone: "success" | "error") => void;
};

const ASK_KEY = "wallet_helper_ask"; // "no" = Not now was tapped
const SALE_WINDOW_MS = 30 * 60 * 1000;

export default function WalletInbox(props: WalletInboxProps) {
  const db = useSQLiteContext();
  const { t } = useTranslation();
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const available = walletWatchAvailable();

  const [access, setAccess] = useState(false);
  const [asked, setAsked] = useState(true); // until the setting is read: don't ask
  const [notes, setNotes] = useState<WalletNote[]>([]);

  // Check access and pick up what arrived while Sarry was closed
  const refresh = useCallback(() => {
    if (!available) {
      return;
    }
    const allowed = hasWalletAccess();
    setAccess(allowed);
    if (allowed) {
      const waiting = takeWalletNotes();
      if (waiting.length > 0) {
        setNotes((list) => [...list, ...waiting]);
      }
    }
  }, [available]);

  // Every time Home comes into view
  useFocusEffect(refresh);

  // Back from Android's settings (after Turn on), or from the GCash app
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        refresh();
      }
    });
    return () => subscription.remove();
  }, [refresh]);

  // New ones while Sarry is open: show at once, with a small tick
  useEffect(() => {
    if (!available) {
      return;
    }
    return onWalletNote((note) => {
      keyTap();
      setNotes((list) => [...list, note]);
    });
  }, [available]);

  useEffect(() => {
    getSetting(db, ASK_KEY)
      .then((saved) => setAsked(saved === "no"))
      .catch(() => setAsked(true));
  }, []);

  if (!available) {
    return null;
  }

  // ── Not allowed yet: ask once ──
  if (!access) {
    if (asked) {
      return null;
    }
    return (
      <Animated.View entering={FadeInDown.duration(200)} style={styles.card}>
        <View style={styles.top}>
          <View style={[styles.iconBox, { backgroundColor: colors.blueBg }]}>
            <SarryIcon name="phone" size={font(26)} />
          </View>
          <Text style={[styles.title, styles.flex1]}>{t("wallet.askTitle")}</Text>
        </View>
        <Text style={styles.text}>{t("wallet.askText")}</Text>
        <Text style={styles.hint}>{t("wallet.askHow")}</Text>
        <View style={styles.buttons}>
          <Button
            title={t("wallet.notNow")}
            color="grey"
            outline
            size="small"
            style={styles.flex1}
            onPress={() => {
              setAsked(true);
              setSetting(db, ASK_KEY, "no").catch((error) => console.log("Couldn't save:", error));
            }}
          />
          <Button title={t("wallet.turnOn")} color="blue" size="small" style={styles.flex1} onPress={openWalletAccessSettings} />
        </View>
      </Animated.View>
    );
  }

  if (notes.length === 0) {
    return null;
  }

  // ── The oldest waiting notification ──
  const note = notes[0];
  const walletName = note.wallet === "maya" ? "Maya" : "GCash";
  const amountText = formatPeso(note.amount);

  function done() {
    // This one is handled: the next one (if any) shows
    setNotes((list) => list.slice(1));
  }

  // "A sale": the cash receipt with the same total, closest in time, within
  // 30 minutes of the notification, becomes paid by GCash / Maya
  async function markSale() {
    try {
      const receipts = await getReceipts(db, 1);
      let best: { id: number; distance: number } | null = null;
      for (const receipt of receipts) {
        if (receipt.method !== "cash" || receipt.customerId !== null) {
          continue; // already GCash / Maya, or put on utang
        }
        if (Math.abs(receipt.total - note.amount) > 0.005) {
          continue;
        }
        // "2026-11-05 14:05:00" (local time) → a time JavaScript can compare
        const at = new Date(receipt.at.replace(" ", "T")).getTime();
        const distance = Math.abs(at - note.postedAt);
        if (distance <= SALE_WINDOW_MS && (best === null || distance < best.distance)) {
          best = { id: receipt.id, distance: distance };
        }
      }
      if (best === null) {
        props.onMessage(t("wallet.noReceipt", { amount: amountText }), "error");
        return;
      }
      await changeReceiptMethod(db, best.id, note.wallet);
      // The owner matched it to GCash's own notification: no need to ask again
      await setPaymentSeen(db, best.id, true);
      props.onMessage(t("wallet.markedSale", { receipt: receiptNumber(best.id), wallet: walletName }), "success");
      done();
    } catch (error) {
      console.log("Couldn't mark the sale:", error);
      props.onMessage(t("wallet.noReceipt", { amount: amountText }), "error");
    }
  }

  function openService(kind: ServicePrefill["kind"]) {
    // From a GCash / Maya notification, even load came out of that wallet
    props.openService({ kind: kind, wallet: note.wallet, amount: note.amount });
    done();
  }

  let headline = t("wallet.received", { amount: amountText });
  if (note.kind === "sent") {
    headline = t("wallet.sent", { amount: amountText });
  } else if (note.kind === "load") {
    headline = t("wallet.load", { amount: amountText });
  }

  return (
    // key: each notification enters on its own
    <Animated.View key={note.id} entering={FadeInDown.duration(200)} style={styles.card}>
      <View style={styles.top}>
        <View style={[styles.iconBox, { backgroundColor: colors.blueBg }]}>
          <SarryIcon name="phone" size={font(26)} />
        </View>
        <View style={styles.flex1}>
          <Text style={styles.wallet}>
            {walletName}
            {notes.length > 1 ? ` · ${t("wallet.more", { count: notes.length - 1 })}` : ""}
          </Text>
          <Text style={styles.title}>{headline}</Text>
        </View>
      </View>
      {/* GCash's own words, so the owner can see it's the right one */}
      <Text style={styles.text} numberOfLines={2}>
        {note.text}
      </Text>
      <View style={styles.buttons}>
        {note.kind === "received" ? (
          <>
            <Button title={t("wallet.sale")} color="green" size="small" style={styles.flex1} onPress={markSale} />
            <Button title={t("wallet.cashOut")} color="blue" size="small" style={styles.flex1} onPress={() => openService("cashout")} />
          </>
        ) : note.kind === "sent" ? (
          <Button title={t("wallet.cashIn")} color="blue" size="small" style={styles.flex1} onPress={() => openService("cashin")} />
        ) : (
          <Button title={t("wallet.loadButton")} color="blue" size="small" style={styles.flex1} onPress={() => openService("load")} />
        )}
      </View>
      <Button title={t("wallet.dismiss")} color="grey" outline size="small" onPress={done} />
    </Animated.View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    card: {
      gap: 8,
      padding: 14,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    top: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    iconBox: {
      width: 44,
      height: 44,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
    },
    wallet: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.blue,
    },
    title: {
      fontSize: font(16),
      fontFamily: fonts.label,
      color: colors.text,
    },
    text: {
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    hint: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
    buttons: {
      flexDirection: "row",
      gap: 8,
    },
    flex1: {
      flex: 1,
    },
  });
}

import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

// The GCash helper: Sarry reads GCash's and Maya's notifications on THIS
// phone ("You have received ₱500.00 from JU** DE**. Ref. No. 1234 567 890")
// and offers to record them in one tap, instead of typing.
//
// The native part is our own small module (modules/sarry-wallet-watch,
// Kotlin). It only exists in real builds and Sarry Dev, not in Expo Go:
// then `native` is null and the helper simply isn't offered.
//
// Needs: GCash (or Maya) installed on the same phone, and the owner turning
// on notification access for Sarry once (Android settings). Sarry keeps only
// GCash / Maya notifications, on this phone; nothing is sent anywhere.

// A notification as the native part hands it over
export type RawWalletNote = {
  id: string;
  packageName: string;
  title: string;
  text: string;
  postedAt: number; // ms since 1970
};

// What Sarry understood from it
export type WalletNote = {
  id: string;
  wallet: "gcash" | "maya";
  kind: "received" | "sent" | "load";
  amount: number;
  reference: string | null; // the Ref. No. (digits only), when it has one
  text: string; // the notification's own words, to show as they are
  postedAt: number;
};

// What listening returns: call remove() to stop
type Subscription = { remove(): void };

type NativeWalletWatch = {
  hasAccess(): boolean;
  openAccessSettings(): void;
  takePending(): RawWalletNote[];
  addListener(eventName: "onWalletNotification", listener: (note: RawWalletNote) => void): Subscription;
};

// null in Expo Go, on iPhone, or in an old build without the module
const native = Platform.OS === "android" ? requireOptionalNativeModule<NativeWalletWatch>("SarryWalletWatch") : null;

// Can this build read notifications at all?
// Switched off for v1.8.0: Play Protect blocks sideloaded APKs that declare a
// notification listener. Set to true AND restore the <service> in
// modules/sarry-wallet-watch/android/src/main/AndroidManifest.xml to bring it back.
const WALLET_WATCH_ENABLED = false;

export function walletWatchAvailable(): boolean {
  return WALLET_WATCH_ENABLED && native !== null;
}

// Has the owner turned on notification access for Sarry?
export function hasWalletAccess(): boolean {
  if (native === null) {
    return false;
  }
  try {
    return native.hasAccess();
  } catch (error) {
    console.log("Couldn't check notification access:", error);
    return false;
  }
}

// Opens Android's "Notification access" page (Sarry → allow)
export function openWalletAccessSettings() {
  try {
    native?.openAccessSettings();
  } catch (error) {
    console.log("Couldn't open notification access:", error);
  }
}

// The notifications that arrived since last time (also while Sarry was
// closed), understood. The list is emptied: each is offered once.
export function takeWalletNotes(): WalletNote[] {
  if (native === null) {
    return [];
  }
  try {
    const notes: WalletNote[] = [];
    for (const raw of native.takePending()) {
      const note = parseWalletNote(raw);
      if (note !== null) {
        notes.push(note);
      }
    }
    return notes;
  } catch (error) {
    console.log("Couldn't read wallet notifications:", error);
    return [];
  }
}

// A new one while Sarry is open. Returns a function that stops listening.
export function onWalletNote(listener: (note: WalletNote) => void): () => void {
  if (native === null) {
    return () => {};
  }
  const subscription = native.addListener("onWalletNotification", (raw) => {
    const note = parseWalletNote(raw);
    if (note !== null) {
      listener(note);
    }
  });
  return () => subscription.remove();
}

// ─── Understanding the words ─────────────────────────────────────────
// GCash and Maya change their wording now and then, so this looks for the
// MEANING, not one exact sentence:
//   the amount: the first "₱500.00" / "PHP 500" / "P500"
//   the kind: "received" → money came in; "load" → bought load;
//             "sent" / "paid" / "transferred" → money went out
//   the Ref. No.: the digits after "Ref"
// A notification without an amount or a kind (promos, login codes) is skipped.
// When Sarry can't understand one, the owner types it like before.

// "₱1,234.50" / "PHP 1234.50" / "P500" → 1234.5. The "P" needs a digit right
// after it (with an optional space), so words like "Pay" don't count.
const AMOUNT = /(?:₱|PHP|Php|php|P)\s?(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/;
// "Ref. No. 1234 567 890" / "Ref No: 1234567890" / "Reference number 123456"
const REFERENCE = /ref(?:erence)?\.?\s*(?:no\.?|number|#)?\s*[:.]?\s*(\d[\d ]{4,}\d)/i;

export function parseWalletNote(raw: RawWalletNote): WalletNote | null {
  const words = `${raw.title} ${raw.text}`;
  const lower = words.toLowerCase();

  const amountMatch = words.match(AMOUNT);
  if (amountMatch === null) {
    return null;
  }
  const amount = parseFloat(amountMatch[1].replace(/,/g, ""));
  if (isNaN(amount) || amount <= 0) {
    return null;
  }

  // The order matters: "received" first ("You have received ₱500 ... sent
  // by"), then load, then money going out
  let kind: WalletNote["kind"] | null = null;
  if (/received|natanggap|credited|you got/.test(lower)) {
    kind = "received";
  } else if (/\bload\b|e-load|eload|regular load|promo load/.test(lower)) {
    kind = "load";
  } else if (/\bsent\b|you paid|\bpaid\b|transferred|ipinadala/.test(lower)) {
    kind = "sent";
  }
  if (kind === null) {
    return null;
  }

  const referenceMatch = words.match(REFERENCE);
  const reference = referenceMatch !== null ? referenceMatch[1].replace(/\s/g, "") : null;

  return {
    id: raw.id,
    wallet: raw.packageName.toLowerCase().includes("maya") ? "maya" : "gcash",
    kind: kind,
    amount: amount,
    reference: reference,
    text: raw.text !== "" ? raw.text : raw.title,
    postedAt: raw.postedAt,
  };
}

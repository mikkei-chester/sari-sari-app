// The owner PIN, the recovery code, fingerprint unlock, and the lock settings.
//
// WHERE THINGS ARE KEPT
// - The PIN and the recovery code are never saved as they are. We save a
//   HASH: a scrambled fingerprint of the text. Checking a PIN = hash what was
//   typed and compare the two hashes. Nobody can turn a hash back into the PIN.
// - They live in expo-secure-store (the phone's locked keychain), NOT in the
//   database. So they're not inside backup files either: after restoring on
//   another phone, set the PIN again.
// - "Lock the app" on/off is in secure-store too (it belongs to THIS phone;
//   a restored backup must never lock you out of a phone with no PIN).
// - Relock time, fingerprint on/off and Counter Mode are normal settings (db).
import * as Crypto from "expo-crypto";
import * as LocalAuthentication from "expo-local-authentication";
import * as SecureStore from "expo-secure-store";
import { SQLiteDatabase } from "expo-sqlite";

import { getOwnerPin, getSetting, setOwnerPin, setSetting } from "@/db";

const PIN_HASH = "pin_hash";
const PIN_SALT = "pin_salt";
const RECOVERY_HASH = "recovery_hash";
const LOCK_ENABLED = "lock_enabled";
// Wrong PIN guesses: how many in a row, and until when the pad must wait.
// In secure-store (not memory), so closing the app doesn't reset them.
const PIN_FAILS = "pin_fails";
const PIN_WAIT_UNTIL = "pin_wait_until";
// When the last wrong try happened. If the phone clock is set BACKWARDS, we
// never treat "now" as earlier than this, so the wait can't be skipped that way.
const PIN_LAST_TRY = "pin_last_try";
// After this many wrong PINs in a row, the pad waits 30 s, then twice as long
// after each further wrong PIN (60 s, 2 min...), at most 15 minutes. So
// nobody can try all 10,000 four-digit PINs.
const FREE_TRIES = 5;
const FIRST_WAIT_MS = 30 * 1000;
const MAX_WAIT_MS = 15 * 60 * 1000;

// Relock choices (minutes in the background before asking again). 0 = immediately.
export const RELOCK_CHOICES = [0, 1, 5, 15];
const DEFAULT_RELOCK_MINUTES = 5;

// Bytes → hex text, e.g. [255, 1] → "ff01"
function toHex(bytes: Uint8Array): string {
  let text = "";
  for (const byte of bytes) {
    text = text + byte.toString(16).padStart(2, "0");
  }
  return text;
}

// The hash of a secret. The SALT is random text made once per phone and
// mixed in, so the same PIN gives a different hash on every phone.
async function hashOf(secret: string, salt: string): Promise<string> {
  return await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, salt + ":" + secret);
}

async function getSalt(): Promise<string> {
  let salt = await SecureStore.getItemAsync(PIN_SALT);
  if (salt === null) {
    salt = toHex(Crypto.getRandomBytes(16));
    await SecureStore.setItemAsync(PIN_SALT, salt);
  }
  return salt;
}

// ─── PIN ──────────────────────────────────────────────────────────────

export async function hasPin(): Promise<boolean> {
  return (await SecureStore.getItemAsync(PIN_HASH)) !== null;
}

// Is this the right PIN?
export async function checkPin(pin: string): Promise<boolean> {
  const saved = await SecureStore.getItemAsync(PIN_HASH);
  if (saved === null) {
    return false;
  }
  return (await hashOf(pin, await getSalt())) === saved;
}

// Seconds left before the PIN pad can be used again (0 = now)
export async function pinWaitSeconds(): Promise<number> {
  const until = await SecureStore.getItemAsync(PIN_WAIT_UNTIL);
  if (until === null) {
    return 0;
  }
  const lastTry = Number((await SecureStore.getItemAsync(PIN_LAST_TRY)) ?? "0");
  const now = Math.max(Date.now(), lastTry); // clock set backwards: still "after the last try"
  const left = Number(until) - now;
  return left > 0 ? Math.ceil(left / 1000) : 0;
}

// A whole PIN was typed and it was wrong: count it, and wait if too many
export async function notePinWrong() {
  const fails = Number((await SecureStore.getItemAsync(PIN_FAILS)) ?? "0") + 1;
  await SecureStore.setItemAsync(PIN_FAILS, String(fails));
  await SecureStore.setItemAsync(PIN_LAST_TRY, String(Date.now()));
  if (fails >= FREE_TRIES) {
    // 2 ** n = 2 to the power n: 1, 2, 4, 8... → 30 s, 60 s, 2 min, 4 min...
    const wait = Math.min(FIRST_WAIT_MS * 2 ** (fails - FREE_TRIES), MAX_WAIT_MS);
    await SecureStore.setItemAsync(PIN_WAIT_UNTIL, String(Date.now() + wait));
  }
}

// The right PIN (or the fingerprint): start counting from zero again
export async function notePinRight() {
  await SecureStore.deleteItemAsync(PIN_FAILS);
  await SecureStore.deleteItemAsync(PIN_WAIT_UNTIL);
  await SecureStore.deleteItemAsync(PIN_LAST_TRY);
}

// Save a new PIN. Gives back a NEW recovery code to show ONCE.
export async function setPin(pin: string): Promise<string> {
  await SecureStore.setItemAsync(PIN_HASH, await hashOf(pin, await getSalt()));
  return await makeRecoveryCode();
}

// Remove the PIN: also turns the app lock off (nothing to unlock with)
export async function removePin() {
  await SecureStore.deleteItemAsync(PIN_HASH);
  await SecureStore.deleteItemAsync(RECOVERY_HASH);
  await SecureStore.deleteItemAsync(LOCK_ENABLED);
}

// ─── Recovery code ────────────────────────────────────────────────────

// Letters and numbers that can't be mixed up (no 0/O, 1/I/L)
const CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

// A new recovery code like "K7QM-3XPA". Only its hash is saved: the owner
// writes the code down. Making a new one replaces the old one.
export async function makeRecoveryCode(): Promise<string> {
  const bytes = Crypto.getRandomBytes(8);
  let code = "";
  for (let i = 0; i < bytes.length; i++) {
    if (i === 4) {
      code = code + "-";
    }
    code = code + CODE_LETTERS[bytes[i] % CODE_LETTERS.length];
  }
  await SecureStore.setItemAsync(RECOVERY_HASH, await hashOf(code, await getSalt()));
  return code;
}

export async function hasRecoveryCode(): Promise<boolean> {
  return (await SecureStore.getItemAsync(RECOVERY_HASH)) !== null;
}

// (Not called "useRecoveryCode": names starting with "use" are for React hooks.)
// Forgot the PIN: the right recovery code removes the PIN (it works ONCE,
// because the PIN and the code are both gone afterwards).
// Spaces, dashes and small letters don't matter: "k7qm 3xpa" works too.
// Guessing limit: a wrong code counts as a failed try on the SAME counter the
// PIN pad uses (notePinWrong), so it gets the same waits. While a wait is on,
// the code is refused (false) without even being checked; the screen can ask
// pinWaitSeconds() to show how long. A right code resets the counter.
export async function redeemRecoveryCode(typed: string): Promise<boolean> {
  const saved = await SecureStore.getItemAsync(RECOVERY_HASH);
  if (saved === null) {
    return false;
  }
  if ((await pinWaitSeconds()) > 0) {
    return false; // still waiting: no guesses allowed
  }
  const clean = typed.toUpperCase().replace(/[^A-Z0-9]/g, ""); // keep only letters and numbers
  const code = clean.slice(0, 4) + "-" + clean.slice(4);
  if (clean.length !== 8 || (await hashOf(code, await getSalt())) !== saved) {
    await notePinWrong(); // a badly typed code counts too
    return false;
  }
  await removePin();
  await notePinRight(); // right code: counter back to zero
  return true;
}

// ─── App lock ─────────────────────────────────────────────────────────

export async function isLockEnabled(): Promise<boolean> {
  // Only locked if there's also a PIN (never lock with no way in)
  return (await SecureStore.getItemAsync(LOCK_ENABLED)) === "1" && (await hasPin());
}

export async function setLockEnabled(enabled: boolean) {
  if (enabled) {
    await SecureStore.setItemAsync(LOCK_ENABLED, "1");
  } else {
    await SecureStore.deleteItemAsync(LOCK_ENABLED);
  }
}

// ─── PIN once ─────────────────────────────────────────────────────────
// After the right PIN (or fingerprint), protected actions don't ask again
// for a few minutes, so editing 5 products asks once, not 5 times.
// A plain variable OUTSIDE any component: every screen shares it, and it
// lives as long as the app is open. (useState would belong to one screen.)
export const PIN_GRACE_MINUTES = 5;
let pinOkUntil = 0; // a time in milliseconds; 0 = locked

export function rememberPinOk() {
  pinOkUntil = Date.now() + PIN_GRACE_MINUTES * 60 * 1000;
}

export function pinRecentlyOk(): boolean {
  return Date.now() < pinOkUntil;
}

// Back to "ask every time": after 1+ minute away from the app, and when
// Counter Mode starts (a helper takes the phone)
export function forgetPinOk() {
  pinOkUntil = 0;
}

export async function getRelockMinutes(db: SQLiteDatabase): Promise<number> {
  const saved = await getSetting(db, "relock_minutes");
  const minutes = saved !== null ? parseInt(saved, 10) : NaN;
  return RELOCK_CHOICES.includes(minutes) ? minutes : DEFAULT_RELOCK_MINUTES;
}

export async function setRelockMinutes(db: SQLiteDatabase, minutes: number) {
  await setSetting(db, "relock_minutes", String(minutes));
}

// ─── Fingerprint / face ───────────────────────────────────────────────

// Can this phone unlock with a fingerprint (or face), and is one set up?
export async function canUseBiometrics(): Promise<boolean> {
  try {
    return (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
  } catch {
    return false;
  }
}

// Fingerprint on/off (default on, when the phone has it)
export async function getBiometricsOn(db: SQLiteDatabase): Promise<boolean> {
  return (await getSetting(db, "lock_biometrics")) !== "0";
}

export async function setBiometricsOn(db: SQLiteDatabase, on: boolean) {
  await setSetting(db, "lock_biometrics", on ? "1" : "0");
}

// "Hide the app in recent apps": while the lock is on (and Counter Mode is
// off), the phone shows a blank picture in the recents list and blocks
// screenshots. Off by default, because blocking screenshots surprises people.
export async function getHideInRecents(db: SQLiteDatabase): Promise<boolean> {
  return (await getSetting(db, "hide_in_recents")) === "1";
}

export async function setHideInRecents(db: SQLiteDatabase, on: boolean) {
  await setSetting(db, "hide_in_recents", on ? "1" : "0");
}

// While the fingerprint popup is open, some phones say the app went to the
// background. The app lock must not count that as "left the app".
// A plain variable in this file (not state): nothing needs to redraw for it.
let biometricsOpen = false;

export function isAskingBiometrics(): boolean {
  return biometricsOpen;
}

// Show the phone's fingerprint popup. true = it was the owner.
// disableDeviceFallback: no "use the phone's own PIN" option; our PIN is the fallback.
export async function askBiometrics(promptMessage: string, cancelLabel: string): Promise<boolean> {
  biometricsOpen = true;
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: promptMessage,
      cancelLabel: cancelLabel,
      disableDeviceFallback: true,
    });
    if (result.success) {
      await notePinRight(); // the owner's finger: wrong-PIN count back to zero
    }
    return result.success;
  } catch {
    return false;
  } finally {
    // The "back to the app" news can come a moment AFTER the popup closes
    setTimeout(() => {
      biometricsOpen = false;
    }, 1000);
  }
}

// ─── Counter Mode ─────────────────────────────────────────────────────

export async function getCounterMode(db: SQLiteDatabase): Promise<boolean> {
  return (await getSetting(db, "counter_mode")) === "1";
}

export async function setCounterMode(db: SQLiteDatabase, on: boolean) {
  await setSetting(db, "counter_mode", on ? "1" : null);
}

// ─── The old plain PIN (v5) ───────────────────────────────────────────

// Before v9 the owner PIN was saved as plain text in settings.owner_pin.
// Move it into secure-store as a hash, then delete the plain one.
// Runs at every start (an old backup can bring the plain PIN back).
// Gives back true if a PIN was moved (it has no recovery code yet).
export async function moveOldPin(db: SQLiteDatabase): Promise<boolean> {
  const oldPin = await getOwnerPin(db);
  if (oldPin === null) {
    return false;
  }
  let moved = false;
  if (!(await hasPin())) {
    await SecureStore.setItemAsync(PIN_HASH, await hashOf(oldPin, await getSalt()));
    moved = true;
  }
  await setOwnerPin(db, null); // the plain text PIN is gone either way
  return moved;
}

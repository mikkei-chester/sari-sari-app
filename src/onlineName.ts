import Constants from "expo-constants";

import { isStoreCode } from "@/labels";

// Looks up a scanned barcode's name on the internet (Add Product), only when
// the owner turned "Find names online" on. Asks Open Food Facts: a free
// product list made by volunteers. ONLY the barcode number is sent, nothing
// about the store. Their names are uneven, so the owner always checks it.

// Saved in `settings`: "1" = on, "0" = off, nothing = never asked yet
export const ONLINE_NAMES_KEY = "online_names";

// Open Food Facts asks for a way to reach the app's maker: Sarry's Facebook page
const CONTACT = "https://www.facebook.com/profile.php?id=61596296861885";

// Give up after this long: the owner is faster typing it
const WAIT_MS = 8000;

// What came back: a name, nothing for this barcode, or no answer at all
// (no internet, too slow, their website is down)
export type OnlineAnswer = { state: "found"; name: string } | { state: "none" } | { state: "failed" };

// Codes already asked while the app is open, so going Back and Next doesn't
// ask again. "failed" isn't kept: the internet may be back.
const asked = new Map<string, OnlineAnswer>();

// Only a real factory barcode can be on their list: 8, 12 or 13 digits.
// Codes starting with 2 are made by stores (Sarry's own labels too).
export function canLookUp(barcode: string): boolean {
  const code = barcode.trim();
  if (!/^(\d{8}|\d{12,13})$/.test(code) || isStoreCode(code)) {
    return false;
  }
  return !(code.length === 13 && code.startsWith("2"));
}

export async function lookUpName(barcode: string): Promise<OnlineAnswer> {
  const code = barcode.trim();
  const before = asked.get(code);
  if (before !== undefined) {
    return before;
  }

  // AbortController = a stop button for fetch. The timer presses it.
  const stopper = new AbortController();
  const timer = setTimeout(() => stopper.abort(), WAIT_MS);
  try {
    // product_type=all: food, and also soap, shampoo and other things
    const address =
      `https://world.openfoodfacts.org/api/v2/product/${code}.json` +
      "?product_type=all&fields=product_name,product_name_en,brands,quantity";
    // They ask every app to say what it is: "Sarry/1.9.0 (Android; contact)"
    const version = Constants.expoConfig?.version ?? "?";
    const response = await fetch(address, {
      headers: { "User-Agent": `Sarry/${version} (Android; ${CONTACT})` },
      signal: stopper.signal,
    });
    // 404 = "we don't have it". Anything else that isn't OK = their problem
    if (!response.ok && response.status !== 404) {
      return { state: "failed" };
    }
    const name = nameFrom(await response.json());
    const answer: OnlineAnswer = name !== "" ? { state: "found", name: name } : { state: "none" };
    asked.set(code, answer);
    return answer;
  } catch (error) {
    console.log("Couldn't look up the name online:", error);
    return { state: "failed" };
  } finally {
    clearTimeout(timer);
  }
}

// A size like "55g", "1.5 L" or "230 ml"
const SIZE = /\d+([.,]\d+)?\s?(kg|g|mg|ml|cl|l|oz|pcs)\b/i;

// Their answer → a name for the store. `unknown` = it comes from outside, so
// every part is checked before it's used.
export function nameFrom(answer: unknown): string {
  const product = (answer as { product?: Record<string, unknown> } | null)?.product;
  if (product === undefined || product === null) {
    return "";
  }
  let name = clean(product.product_name) || clean(product.product_name_en);
  if (name === "") {
    return "";
  }
  // "Original" alone says nothing: put the (first) brand in front
  const brand = clean(product.brands).split(",")[0].trim();
  const words = name.replace(SIZE, "").trim().split(" ");
  if (words.length === 1 && brand !== "" && !name.toLowerCase().includes(brand.toLowerCase())) {
    name = brand + " " + name;
  }
  // Add the size when the name has none and theirs looks like a real one
  const size = clean(product.quantity).match(SIZE);
  if (!SIZE.test(name) && size !== null) {
    name = name + " " + size[0];
  }
  // "bear brand" or "BEAR BRAND" → "Bear Brand". Mixed letters stay as they are.
  if (name === name.toLowerCase() || name === name.toUpperCase()) {
    name = name.toLowerCase().replace(/(^|\s)[a-z]/g, (letter) => letter.toUpperCase());
  }
  // "1.5l" → "1.5L" (a small l looks like a 1)
  name = name.replace(/(\d)\s?l\b/g, "$1L");
  return name.slice(0, 60).trim();
}

// Any value → one tidy line of text. Takes out their "(w)" and "(r)" marks.
function clean(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }
  return value.replace(/\([a-z]\)/gi, " ").replace(/\s+/g, " ").trim();
}

// Printable labels for products WITHOUT a barcode.
// Each one gets its own "in-store" EAN-13 code, saved as its barcode, so
// scanning the label sells it like any factory barcode (no new selling code).
//
// Why EAN-13 starting with "20": codes 20…29 are kept worldwide for a store's
// OWN use, so they never clash with a real product's barcode. Our scanner
// already reads EAN-13 fast, and the number is printed under the bars.
//   2 0 | 0 0 0 0 0 0 0 1 2 3 | 4
//   ^^    the product's id      ^ check digit (catches a wrong digit)
// No library: the bars come from the EAN-13 standard's three small tables.
import { formatPeso } from "@/theme";

const STORE_PREFIX = "20";

// The check digit: from the left, digits are counted ×1, ×3, ×1, ×3…;
// the check digit makes the total a multiple of 10.
export function ean13CheckDigit(first12: string): number {
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const digit = Number(first12[i]);
    sum = sum + (i % 2 === 0 ? digit : digit * 3);
  }
  return (10 - (sum % 10)) % 10;
}

// The product's in-store code, e.g. id 123 → "2000000001239"
export function storeCodeFor(productId: number): string {
  const first12 = STORE_PREFIX + String(productId).padStart(10, "0");
  return first12 + ean13CheckDigit(first12);
}

// Is this one of OUR codes (so we can print it again)?
export function isStoreCode(barcode: string | null): boolean {
  return (
    barcode !== null &&
    /^\d{13}$/.test(barcode) &&
    barcode.startsWith(STORE_PREFIX) &&
    ean13CheckDigit(barcode.slice(0, 12)) === Number(barcode[12])
  );
}

// ── Drawing the bars ──
// Each digit is 7 thin stripes ("modules"): 1 = black, 0 = white.
// The left half uses table L or G (the FIRST digit decides which, digit by
// digit); the right half uses table R.
const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const G = ["0100111", "0110011", "0011011", "0100001", "0011101", "0111001", "0000101", "0010001", "0001001", "0010111"];
const R = ["1110010", "1100110", "1101100", "1000010", "1011100", "1001110", "1010000", "1000100", "1001000", "1110100"];
const PARITY = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];

// The 95 stripes of an EAN-13 code: start 101, 6 digits, middle 01010, 6 digits, end 101
export function ean13Modules(code: string): string {
  const first = Number(code[0]);
  let bits = "101";
  for (let i = 1; i <= 6; i++) {
    const digit = Number(code[i]);
    bits = bits + (PARITY[first][i - 1] === "L" ? L[digit] : G[digit]);
  }
  bits = bits + "01010";
  for (let i = 7; i <= 12; i++) {
    bits = bits + R[Number(code[i])];
  }
  return bits + "101";
}

// The barcode as an SVG picture: black rectangles for each run of 1s.
// The start, middle and end guards are a little longer (like real labels).
export function ean13Svg(code: string, widthMm: number, heightMm: number): string {
  const bits = ean13Modules(code);
  const quiet = 9; // white space on each side, in modules (scanners need it)
  const total = bits.length + quiet * 2;
  const guards = new Set<number>();
  for (const at of [0, 1, 2, 45, 46, 47, 48, 49, 92, 93, 94]) {
    guards.add(at);
  }
  let rects = "";
  let i = 0;
  while (i < bits.length) {
    if (bits[i] === "1") {
      let run = 1;
      while (i + run < bits.length && bits[i + run] === "1") {
        run = run + 1;
      }
      const long = guards.has(i);
      rects += `<rect x="${quiet + i}" y="0" width="${run}" height="${long ? 100 : 90}" fill="#000"/>`;
      i = i + run;
    } else {
      i = i + 1;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} 100" preserveAspectRatio="none" width="${widthMm}mm" height="${heightMm}mm">${rects}</svg>`;
}

// ── The sheet ──
export type LabelItem = { name: string; price: number; code: string };

// HTML for A4 sheets of 24 labels (3 × 8, the common 70 × 37 mm stickers).
// expo-print turns it into a PDF / sends it to a printer.
// A product saved with "Price later" (price 0) gets an EMPTY price line, never
// ₱0.00: the owner can write the price on the sticker by hand. (&nbsp; keeps
// the line's height, so the barcode sits in the same place on every label.)
export function labelSheetHtml(items: LabelItem[], storeName: string | null): string {
  const cells = items
    .map(
      (item) => `<div class="label">
  <div class="name">${escapeHtml(item.name)}</div>
  <div class="price">${item.price > 0 ? escapeHtml(formatPeso(item.price)) : "&nbsp;"}</div>
  ${ean13Svg(item.code, 46, 11)}
  <div class="digits">${item.code[0]} ${item.code.slice(1, 7)} ${item.code.slice(7)}</div>
  <div class="store">${escapeHtml(storeName ?? "Sarry")}</div>
</div>`
    )
    .join("");
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@page { size: A4; margin: 0; }
body { margin: 0; font-family: Arial, Helvetica, sans-serif; }
.sheet { display: grid; grid-template-columns: repeat(3, 70mm); grid-auto-rows: 37mm; }
.label { box-sizing: border-box; padding: 2.5mm 3mm; display: flex; flex-direction: column; align-items: center;
  justify-content: center; text-align: center; overflow: hidden; border: 0.2mm dashed #ccc; break-inside: avoid; }
.name { font-size: 9pt; font-weight: bold; line-height: 1.15; max-height: 2.3em; overflow: hidden; }
.price { font-size: 15pt; font-weight: bold; margin: 0.5mm 0 1mm; }
.digits { font-size: 8pt; letter-spacing: 1.5px; margin-top: 0.3mm; }
.store { font-size: 6pt; color: #666; margin-top: 0.3mm; }
</style></head><body><div class="sheet">${cells}</div></body></html>`;
}

// Product names go into HTML: < > & " must not break the page
export function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

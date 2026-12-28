// May Snap sell an item without a tap? Since 1.11: never. A wrong guess takes
// the wrong item off the stock, so Snap shows its best 3 and you tap one.
// (Barcodes still sell at once: a barcode is never a guess.)
//
// The old switch ("Sell items Snap knows without asking") may still be saved
// as "1" on a phone, so every screen asks this function instead of reading the
// setting itself. To bring it back one day: return saved !== "0".
export function snapSellsItself(saved: string | null): boolean {
  return false;
}

import { Product } from "@/db";

// Small helpers for products bought by the pack (case of 24, box of 10...).
// Stock is always counted in PIECES; these only turn it into words.

// The ready-made pack names in the product form (any other can be typed)
export const PACK_NAMES = ["pack", "case", "box", "dozen", "bundle", "ream"];

// "case" → "cases", "box" → "boxes"; 1 stays as it is
export function packWord(name: string, count: number): string {
  if (count === 1) {
    return name;
  }
  if (name.endsWith("x") || name.endsWith("s") || name.endsWith("ch") || name.endsWith("sh")) {
    return name + "es";
  }
  return name + "s";
}

// 50 pieces in cases of 24 → "2 cases + 2 pcs". null when there's no pack.
// Math.floor = whole packs only; % (remainder) = the loose pieces left over.
export function packBreakdown(stock: number, packName: string | null, packSize: number | null): string | null {
  if (packName === null || packSize === null || packSize < 2) {
    return null;
  }
  const packs = Math.floor(stock / packSize);
  const loose = stock % packSize;
  const parts: string[] = [];
  if (packs > 0) {
    parts.push(`${packs} ${packWord(packName, packs)}`);
  }
  if (loose > 0 || packs === 0) {
    parts.push(`${loose} pcs`);
  }
  return parts.join(" + ");
}

// One product already picked in the restock picker, and how many
// (count = cases when byPack, else pieces)
export type RestockPreset = {
  productId: number;
  count: number;
  byPack: boolean;
};

// A suggested restock: enough to reach DOUBLE the alert level.
// Alert at 5, 2 left → 8 pieces. Bought by the case → whole cases
// (Math.ceil rounds UP: 8 pieces with cases of 24 → 1 case).
export function suggestRestock(product: Product): RestockPreset {
  const target = Math.max(product.lowStockLevel * 2, 1);
  const need = Math.max(1, target - product.stock);
  if (product.packSize !== null && product.packSize >= 2) {
    return { productId: product.id, count: Math.max(1, Math.ceil(need / product.packSize)), byPack: true };
  }
  return { productId: product.id, count: need, byPack: false };
}

// A suggested restock in pieces (a case of 24 × 2 → 48)
export function presetPieces(product: Product, preset: RestockPreset): number {
  if (preset.byPack && product.packSize !== null) {
    return preset.count * product.packSize;
  }
  return preset.count;
}

// The quick restock button's words: "+1 case", "+2 boxes", "+8"
export function presetText(product: Product, preset: RestockPreset): string {
  if (preset.byPack && product.packName !== null) {
    return `+${preset.count} ${packWord(product.packName, preset.count)}`;
  }
  return `+${preset.count}`;
}

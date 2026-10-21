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

import { Product } from "@/db";

// Does this product match what was typed in a search box?
// `searchText` must already be trimmed and lowercase ("" = everything matches).
// It looks in the name AND in the other names ("yelo" finds "Ice"), so loose
// items can be found by the word the customer says.
export function productMatches(product: Product, searchText: string): boolean {
  if (product.name.toLowerCase().includes(searchText)) {
    return true;
  }
  if (product.otherNames === null) {
    return false;
  }
  // "yelo, ice tubig" → ["yelo", "ice tubig"]
  const otherNames = product.otherNames.toLowerCase().split(",");
  for (const otherName of otherNames) {
    if (otherName.trim().includes(searchText)) {
      return true;
    }
  }
  return false;
}

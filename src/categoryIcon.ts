import { CartoonIconName } from "@/icons/cartoonIcons";

// The cartoon icon shown for a product without a photo, from its category
// (drawn in the same style as Sarry's other icons, src/icons/cartoonIcons.ts).
// Names match DEFAULT_CATEGORIES in db.ts; any other category (or none)
// gets the bayong (shopping bag).
const ICONS: Record<string, CartoonIconName> = {
  Drinks: "cat-drinks",
  Snacks: "cat-snacks",
  Noodles: "cat-noodles",
  Canned: "cat-canned",
  "Rice & grains": "cat-rice",
  Condiments: "cat-condiments",
  "Coffee & milk": "cat-coffee",
  Household: "cat-household",
  "Personal care": "cat-personal",
  "Loose items": "cat-loose",
};

export function categoryIcon(category: string | null): CartoonIconName {
  if (category !== null && ICONS[category] !== undefined) {
    return ICONS[category];
  }
  return "shopping-list";
}

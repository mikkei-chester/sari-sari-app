import { MIconName } from "@/components/Icon";

// The icon shown for a product without a photo, from its category.
// Names match DEFAULT_CATEGORIES in db.ts; any other category (or none)
// gets a shopping basket.
const ICONS: Record<string, MIconName> = {
  Drinks: "local-drink",
  Snacks: "cookie",
  Noodles: "ramen-dining",
  Canned: "inventory-2",
  "Rice & grains": "rice-bowl",
  Condiments: "soup-kitchen",
  "Coffee & milk": "coffee",
  Household: "cleaning-services",
  "Personal care": "soap",
  "Loose items": "scale",
};

export function categoryIcon(category: string | null): MIconName {
  if (category !== null && ICONS[category] !== undefined) {
    return ICONS[category];
  }
  return "shopping-basket";
}

// A starter list of products commonly sold in Philippine sari-sari stores
// (well-known brands), for the Essentials screen.
//
// NAMES AND CATEGORIES ONLY, ON PURPOSE: prices differ per store, area and
// month, so every price is typed in by the owner when adding the product.
// Sizes and flavors vary too: the name can be changed in the Add form
// (e.g. "Coke Mismo" → "Coke Mismo 290ml").
// Categories match DEFAULT_CATEGORIES in src/db.ts.

export type Essential = {
  name: string;
  category: string;
  loose?: boolean; // true = sold loose / repacked (no stock count by default)
};

export const ESSENTIALS: Essential[] = [
  // Drinks
  { name: "Coke Mismo", category: "Drinks" },
  { name: "Royal Mismo", category: "Drinks" },
  { name: "Sprite Mismo", category: "Drinks" },
  { name: "C2 Green Tea", category: "Drinks" },
  { name: "Zesto Juice Drink", category: "Drinks" },
  { name: "Cobra Energy Drink", category: "Drinks" },
  { name: "Wilkins Distilled Water", category: "Drinks" },

  // Snacks
  { name: "SkyFlakes Crackers", category: "Snacks" },
  { name: "Fita Crackers", category: "Snacks" },
  { name: "Rebisco Crackers", category: "Snacks" },
  { name: "Piattos", category: "Snacks" },
  { name: "Nova", category: "Snacks" },
  { name: "Chippy", category: "Snacks" },
  { name: "Oishi Prawn Crackers", category: "Snacks" },
  { name: "Boy Bawang Cornick", category: "Snacks" },

  // Noodles
  { name: "Lucky Me! Pancit Canton", category: "Noodles" },
  { name: "Lucky Me! Instant Mami", category: "Noodles" },
  { name: "Payless Pancit Canton", category: "Noodles" },
  { name: "Nissin Cup Noodles", category: "Noodles" },

  // Canned
  { name: "555 Sardines", category: "Canned" },
  { name: "Ligo Sardines", category: "Canned" },
  { name: "Mega Sardines", category: "Canned" },
  { name: "Century Tuna", category: "Canned" },
  { name: "Argentina Corned Beef", category: "Canned" },
  { name: "Purefoods Corned Beef", category: "Canned" },
  { name: "Reno Liver Spread", category: "Canned" },

  // Rice & grains
  { name: "Rice (per kilo)", category: "Rice & grains", loose: true },
  { name: "Sugar (repacked)", category: "Rice & grains", loose: true },

  // Condiments
  { name: "Silver Swan Soy Sauce", category: "Condiments" },
  { name: "Datu Puti Vinegar", category: "Condiments" },
  { name: "UFC Banana Catsup", category: "Condiments" },
  { name: "Ajinomoto", category: "Condiments" },
  { name: "Magic Sarap", category: "Condiments" },
  { name: "Salt (repacked)", category: "Condiments", loose: true },
  { name: "Cooking Oil (repacked)", category: "Condiments", loose: true },

  // Coffee & milk
  { name: "Kopiko Brown Coffee", category: "Coffee & milk" },
  { name: "Nescafé 3-in-1 Original", category: "Coffee & milk" },
  { name: "Great Taste White", category: "Coffee & milk" },
  { name: "Milo (sachet)", category: "Coffee & milk" },
  { name: "Bear Brand Powdered Milk (sachet)", category: "Coffee & milk" },
  { name: "Alaska Evaporada", category: "Coffee & milk" },
  { name: "Alaska Condensada", category: "Coffee & milk" },

  // Household
  { name: "Joy Dishwashing Liquid (sachet)", category: "Household" },
  { name: "Surf Powder (sachet)", category: "Household" },
  { name: "Tide Bar", category: "Household" },
  { name: "Zonrox Bleach", category: "Household" },
  { name: "Downy Fabric Conditioner (sachet)", category: "Household" },
  { name: "Candle", category: "Household" },

  // Personal care
  { name: "Safeguard Soap", category: "Personal care" },
  { name: "Palmolive Shampoo (sachet)", category: "Personal care" },
  { name: "Creamsilk Conditioner (sachet)", category: "Personal care" },
  { name: "Colgate Toothpaste", category: "Personal care" },

  // Loose items
  { name: "Ice (yelo)", category: "Loose items", loose: true },
  { name: "Egg", category: "Loose items" },
  { name: "Pandesal", category: "Loose items" },
];

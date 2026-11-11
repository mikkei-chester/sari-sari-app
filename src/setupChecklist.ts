// "Finish setting up Sarry": the setup steps and whether each is done,
// worked out from what's already saved (nothing to tick by hand).
// No SQL here (db.ts) and no words here (each step has translation keys).
import { SQLiteDatabase } from "expo-sqlite";

import { CartoonIconName } from "@/icons/cartoonIcons";
import { getSetting, Product } from "@/db";
import { hasPin } from "@/lock";

export type SetupStep = {
  key: "store" | "products" | "photos" | "pin" | "qr" | "backup" | "goal";
  icon: CartoonIconName; // Sarry's cartoon icon
  done: boolean;
  route: string; // where tapping the step goes
};

// How many products / photos count as "done"
const PRODUCTS_GOAL = 5;
const PHOTOS_GOAL = 3;

// `products`: the list the screen already read (no need to read it twice)
export async function getSetupSteps(db: SQLiteDatabase, products: Product[]): Promise<SetupStep[]> {
  const withPhoto = products.filter((product) => product.photo !== null).length;
  const qrGcash = await getSetting(db, "qr_gcash");
  const qrMaya = await getSetting(db, "qr_maya");

  return [
    { key: "store", icon: "home", done: (await getSetting(db, "store_name")) !== null, route: "/settings" },
    { key: "products", icon: "add-product", done: products.length >= PRODUCTS_GOAL, route: "/essentials" },
    { key: "photos", icon: "camera", done: withPhoto >= PHOTOS_GOAL, route: "/catalogue" },
    { key: "pin", icon: "pin-lock", done: await hasPin(), route: "/security" },
    { key: "qr", icon: "qr", done: qrGcash !== null || qrMaya !== null, route: "/payment-qr" },
    // A backup SENT somewhere (Back up now), not only the automatic copy on the phone
    { key: "backup", icon: "backup", done: (await getSetting(db, "last_backup_at")) !== null, route: "/backup" },
    { key: "goal", icon: "tour", done: (await getSetting(db, "daily_goal")) !== null, route: "/settings" },
  ];
}

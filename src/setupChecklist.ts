// "Finish setting up Sarry": the setup steps and whether each is done,
// worked out from what's already saved (nothing to tick by hand).
// No SQL here (db.ts) and no words here (each step has translation keys).
import { SQLiteDatabase } from "expo-sqlite";

import { MIconName } from "@/components/Icon";
import { getAllProducts, getSetting } from "@/db";
import { hasPin } from "@/lock";

export type SetupStep = {
  key: "store" | "products" | "photos" | "pin" | "qr" | "backup" | "goal";
  icon: MIconName;
  done: boolean;
  route: string; // where tapping the step goes
};

// How many products / photos count as "done"
const PRODUCTS_GOAL = 5;
const PHOTOS_GOAL = 3;

export async function getSetupSteps(db: SQLiteDatabase): Promise<SetupStep[]> {
  const products = await getAllProducts(db);
  const withPhoto = products.filter((product) => product.photo !== null).length;
  const qrGcash = await getSetting(db, "qr_gcash");
  const qrMaya = await getSetting(db, "qr_maya");

  return [
    { key: "store", icon: "storefront", done: (await getSetting(db, "store_name")) !== null, route: "/settings" },
    { key: "products", icon: "add-circle", done: products.length >= PRODUCTS_GOAL, route: "/add" },
    { key: "photos", icon: "add-a-photo", done: withPhoto >= PHOTOS_GOAL, route: "/catalogue" },
    { key: "pin", icon: "lock", done: await hasPin(), route: "/security" },
    { key: "qr", icon: "qr-code-2", done: qrGcash !== null || qrMaya !== null, route: "/payment-qr" },
    // A backup SENT somewhere (Back up now), not only the automatic copy on the phone
    { key: "backup", icon: "cloud-upload", done: (await getSetting(db, "last_backup_at")) !== null, route: "/backup" },
    { key: "goal", icon: "flag", done: (await getSetting(db, "daily_goal")) !== null, route: "/settings" },
  ];
}

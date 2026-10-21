import { SQLiteDatabase } from "expo-sqlite";

import { getSetting } from "@/db";

// Should the first-time setup (src/app/welcome.tsx) open by itself?
// Only if it was never finished AND no store name is saved, so a phone that
// already uses Sarry (it has a store name) skips it.
export async function needsSetup(db: SQLiteDatabase): Promise<boolean> {
  const done = await getSetting(db, "setup_done");
  const storeName = await getSetting(db, "store_name");
  return done !== "1" && storeName === null;
}

import { SQLiteDatabase } from "expo-sqlite";

import { getSetting, setSetting } from "@/db";

// Front or back camera: ONE choice for every scanner (Scan to sell, Counter
// Mode, Scan, the product form), remembered in settings ("scanner_facing").
// Kept here, outside the components, because a scanner is removed and made
// again after every scan: a module variable lives on.
// (Front camera: the phone can lie on the counter facing up, and the
// customer holds the item over it.)
export type Facing = "back" | "front";

let remembered: Facing | null = null; // null = not read from settings yet

// The choice if it's known already (null = read it with loadFacing)
export function knownFacing(): Facing | null {
  return remembered;
}

export async function loadFacing(db: SQLiteDatabase): Promise<Facing> {
  if (remembered === null) {
    const saved = await getSetting(db, "scanner_facing");
    remembered = saved === "front" ? "front" : "back";
  }
  return remembered;
}

export function saveFacing(db: SQLiteDatabase, facing: Facing) {
  remembered = facing;
  setSetting(db, "scanner_facing", facing).catch((error) => console.log("Couldn't save the camera choice:", error));
}

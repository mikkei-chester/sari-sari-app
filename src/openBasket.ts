import { SQLiteDatabase } from "expo-sqlite";
import { useEffect, useRef } from "react";

import { getSetting, getUnfinishedSales, setSetting } from "@/db";

// An unfinished basket that survives the app being killed.
//
// Scan to sell and Counter Mode save each sale the moment it's scanned; the
// receipt (cash, or on someone's utang) is saved later, on Done / Put on utang.
// If the app dies in between (crash, battery, a phone call), the items used
// to stay as cash sales with no receipt: the drawer looked short and an
// intended utang was never written.
//
// Now the list's sale ids are kept in `settings` while items are on it. When
// the screen opens again, the ones that still have no receipt come back on
// the list, and the owner finishes them with the usual buttons.

// One line on the basket list (the same shape in Scan to sell and Counter Mode)
export type BasketItem = {
  saleId: number;
  productId: number;
  name: string;
  price: number;
  quantity: number;
};

// A custom hook: a function whose name starts with "use", so it can use
// other hooks (useEffect, useRef) inside. Each screen calls it once.
//   key      = where the ids are kept ("open_basket_sell" / "open_basket_counter")
//   items    = the list right now
//   restore  = called once with the unfinished items found at the start
export function useOpenBasket(
  db: SQLiteDatabase,
  key: string,
  items: BasketItem[],
  restore: (unfinished: BasketItem[]) => void
) {
  // false until the old basket was checked: before that, the (empty) list
  // must not be written, or it would erase what we're about to read
  const readyRef = useRef(false);

  // 1. Once, when the screen opens: bring back an unfinished basket
  useEffect(() => {
    async function bringBack() {
      try {
        const saved = await getSetting(db, key);
        if (saved !== null) {
          const ids: number[] = JSON.parse(saved);
          const unfinished = await getUnfinishedSales(db, ids);
          if (unfinished.length > 0) {
            restore(unfinished);
          }
        }
      } catch (error) {
        console.log("Couldn't bring back the last customer:", error);
      }
      readyRef.current = true;
    }
    bringBack();
  }, []);

  // 2. Every time the list changes: keep its sale ids (empty list = remove)
  useEffect(() => {
    if (!readyRef.current) {
      return;
    }
    const ids = items.map((item) => item.saleId);
    setSetting(db, key, ids.length > 0 ? JSON.stringify(ids) : null).catch((error) =>
      console.log("Couldn't keep the basket:", error)
    );
  }, [items]);
}

import { SQLiteDatabase } from "expo-sqlite";

import { OPEN_ENDED } from "@/closed";
import { localDateText } from "@/dates";
import {
  getCustomersWithBalance,
  getLowStockProducts,
  getSalesByProduct,
  getSalesTotals,
  getSetting,
  getTodayDrawerCount,
} from "@/db";

// What the home screen widgets show (SarryWidget.tsx, MoreWidgets.tsx).
// ONE read for all of them, so every widget shows the same moment.
// Kept apart from the widget library on purpose: this file loads fine in
// Expo Go, where the library's native part doesn't exist.
export type WidgetData = {
  sales: number; // today's sales in pesos
  items: number; // pieces sold today
  lowCount: number; // products at or below their alert level
  lowItems: { name: string; stock: number }[]; // the first few, lowest stock first
  topSellers: { name: string; count: number }[]; // today's best 3, like the Today tab (biggest money first)
  utangTotal: number; // what all customers owe together
  utangCount: number; // how many customers owe something
  topDebtor: { id: number; name: string; balance: number } | null; // who owes the most (null = nobody)
  closedToday: boolean; // the day was closed (drawer counted) today
  storeClosed: boolean; // the store is marked closed (Home's "Closed" card)
  afterCloseHour: boolean; // 5 PM or later: time to close the day
  hideMoney: boolean; // Home's Hide is on: no amounts on the home screen
  updatedAt: string; // when these numbers were read, e.g. "6:05 PM"
};

// The widgets' names, the same as in app.json's react-native-android-widget plugin
export const WIDGET_NAME = "SarryToday"; // the first one: today + 2 buttons
export const WIDGET_NAMES = {
  today: WIDGET_NAME,
  todaySmall: "SarryTodaySmall", // 2x2: just the money + items sold
  quickScan: "SarryQuickScan",
  lowStock: "SarryLowStock",
  utang: "SarryUtang",
  closeDay: "SarryCloseDay",
};

// From this hour the Close the day widget says it's time (the same hour as
// Home's evening card, CLOSE_CARD_HOUR in src/app/(tabs)/index.tsx)
const CLOSE_HOUR = 17; // 5 PM

// How many low stock items to keep (the Low stock widget shows what fits)
const LOW_ITEMS_KEPT = 6;
// How many of today's best sellers to keep (the Today widget shows them when it's tall enough)
const TOP_SELLERS_KEPT = 3;

// The phone's time now → "6:05 PM"
function timeNow(): string {
  const now = new Date();
  let hours = now.getHours();
  const amPm = hours < 12 ? "AM" : "PM";
  hours = hours % 12; // 13 → 1
  if (hours === 0) {
    hours = 12; // midnight and noon are "12", not "0"
  }
  const minutes = String(now.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes} ${amPm}`;
}

export async function getWidgetData(db: SQLiteDatabase): Promise<WidgetData> {
  const today = await getSalesTotals(db, 1); // 1 day = today
  // The same read as the Today tab's best-sellers (1 day = today, same day
  // start, biggest money first), so the widget and the app agree
  const byProduct = await getSalesByProduct(db, 1);
  const low = await getLowStockProducts(db); // already lowest stock first
  const customers = await getCustomersWithBalance(db);
  const drawerCount = await getTodayDrawerCount(db); // null = not closed today
  const closedUntil = await getSetting(db, "closed_until");
  const hide = await getSetting(db, "hide_money");

  // The first few low stock items: only the name and stock are needed
  const lowItems: { name: string; stock: number }[] = [];
  for (const product of low.slice(0, LOW_ITEMS_KEPT)) {
    lowItems.push({ name: product.name, stock: product.stock });
  }

  // Today's top 3: only the name and how many pieces
  const topSellers: { name: string; count: number }[] = [];
  for (const product of byProduct.slice(0, TOP_SELLERS_KEPT)) {
    topSellers.push({ name: product.name, count: product.quantity });
  }

  // Add up the utang and find who owes the most
  let utangTotal = 0;
  let utangCount = 0;
  let topDebtor: { id: number; name: string; balance: number } | null = null;
  for (const customer of customers) {
    if (customer.balance > 0) {
      utangTotal = utangTotal + customer.balance;
      utangCount = utangCount + 1;
      if (topDebtor === null || customer.balance > topDebtor.balance) {
        topDebtor = { id: customer.id, name: customer.name, balance: customer.balance };
      }
    }
  }

  // Is the store marked closed? The same test as getClosedState (src/closed.ts),
  // but only READING: that function also saves, and the widget must never
  // write while the app may be saving at the same moment.
  let storeClosed = false;
  if (closedUntil === OPEN_ENDED) {
    storeClosed = true;
  } else if (closedUntil !== null && closedUntil >= localDateText(new Date())) {
    // "2026-10-27" >= "2026-10-27": dates written this way compare like words
    storeClosed = true;
  }

  return {
    sales: today.pesos,
    items: today.items,
    lowCount: low.length,
    lowItems: lowItems,
    topSellers: topSellers,
    utangTotal: utangTotal,
    utangCount: utangCount,
    topDebtor: topDebtor,
    closedToday: drawerCount !== null,
    storeClosed: storeClosed,
    afterCloseHour: new Date().getHours() >= CLOSE_HOUR,
    hideMoney: hide === "1",
    updatedAt: timeNow(),
  };
}

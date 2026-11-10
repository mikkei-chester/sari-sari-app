import { SQLiteDatabase } from "expo-sqlite";

import { getLowStockProducts, getSalesTotals, getSetting } from "@/db";

// What the home screen widget shows (src/widget/SarryWidget.tsx).
// Kept apart from the widget library on purpose: this file loads fine in
// Expo Go, where the library's native part doesn't exist.
export type WidgetData = {
  sales: number; // today's sales in pesos
  items: number; // pieces sold today
  lowCount: number; // products at or below their alert level
  hideMoney: boolean; // Home's Hide is on: no amounts on the home screen
  updatedAt: string; // when these numbers were read, e.g. "6:05 PM"
};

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

// The widget's name, the same as in app.json's react-native-android-widget plugin
export const WIDGET_NAME = "SarryToday";

export async function getWidgetData(db: SQLiteDatabase): Promise<WidgetData> {
  const today = await getSalesTotals(db, 1); // 1 day = today
  const low = await getLowStockProducts(db);
  const hide = await getSetting(db, "hide_money");
  return {
    sales: today.pesos,
    items: today.items,
    lowCount: low.length,
    hideMoney: hide === "1",
    updatedAt: timeNow(),
  };
}

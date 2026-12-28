import { SQLiteDatabase } from "expo-sqlite";

import { categoryIcon } from "@/categoryIcon";
import { getClosedDays, OPEN_ENDED } from "@/closed";
import { getExpiringItems } from "@/expiry";
import { monthOf } from "@/dateBounds";
import { localDateText } from "@/dates";
import {
  getCustomersWithBalance,
  getLastSaleToday,
  getLowStockProducts,
  getMonthDays,
  getSalesByProduct,
  getSalesPerDay,
  getSalesTotals,
  getSetting,
  getTodayDrawerCount,
} from "@/db";
import { CartoonIconName } from "@/icons/cartoonIcons";
import { photoUri } from "@/photos";
import { getStreak } from "@/streak";

// What the home screen widgets show (SarryWidget.tsx, MoreWidgets.tsx).
// ONE read for all of them, so every widget shows the same moment.
// Kept apart from the widget library on purpose: this file loads fine in
// Expo Go, where the library's native part doesn't exist.
// One low stock item on the widget: its photo (a "file://..." path, null =
// no photo) or, without one, its category's cartoon icon, like the app's cards
export type LowItem = { name: string; stock: number; photo: string | null; icon: CartoonIconName };

export type WidgetData = {
  sales: number; // today's sales in pesos
  items: number; // pieces sold today
  lowCount: number; // products at or below their alert level
  lowItems: LowItem[]; // the first few, lowest stock first
  topSellers: { name: string; count: number }[]; // today's best 3, like the Today tab (biggest money first)
  utangTotal: number; // what all customers owe together
  utangCount: number; // how many customers owe something
  topDebtor: { id: number; name: string; balance: number } | null; // who owes the most (null = nobody)
  closedToday: boolean; // the day was closed (drawer counted) today
  storeClosed: boolean; // the store is marked closed (Home's "Closed" card)
  afterCloseHour: boolean; // 5 PM or later: time to close the day
  hideMoney: boolean; // Home's Hide is on: no amounts on the home screen
  lastSaleAt: string | null; // today's last sale, e.g. "12:13 PM" (null = nothing sold today)
  today: string; // today's date, e.g. "2026-11-13"
  week: { day: string; pesos: number }[]; // the last 7 days, oldest first, today last (0 = no sales)
  month: string; // this month, e.g. "2026-11"
  monthDays: { day: string; pesos: number }[]; // this month's days WITH sales
  monthTotal: number; // this month's sales so far
  closedDays: string[]; // days marked closed (the streak skips them)
  streak: number; // store days in a row with a sale (src/streak.ts)
  goal: number; // the daily sales goal (0 = none set)
  expiring: { id: number; name: string; date: string; left: number }[]; // the soonest 3 (expired or within 7 days)
  expiringCount: number; // all of them
  hour: number; // the hour these numbers were read (0-23), for the greeting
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
  streak: "SarryStreak", // this month's calendar + the streak
  expiring: "SarryExpiring", // what expires within 7 days
};

// From this hour the Close the day widget says it's time (the same hour as
// Home's evening card, CLOSE_CARD_HOUR in src/app/(tabs)/index.tsx)
const CLOSE_HOUR = 17; // 5 PM

// How many low stock items to keep (the Low stock widget shows what fits)
const LOW_ITEMS_KEPT = 6;
// How many of today's best sellers to keep (the Today widget shows them when it's tall enough)
const TOP_SELLERS_KEPT = 3;

// A time as the phone shows it → "6:05 PM"
function clockText(time: Date): string {
  let hours = time.getHours();
  const amPm = hours < 12 ? "AM" : "PM";
  hours = hours % 12; // 13 → 1
  if (hours === 0) {
    hours = 12; // midnight and noon are "12", not "0"
  }
  const minutes = String(time.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes} ${amPm}`;
}

// A saved sale time ("2026-11-19 04:13:00", in UTC like every saved time)
// → the phone's own clock ("12:13 PM"). The "Z" at the end tells Date
// "this is UTC", so it moves it to the phone's time zone by itself.
function saleClock(saved: string | null): string | null {
  if (saved === null) {
    return null;
  }
  const time = new Date(saved.replace(" ", "T") + "Z");
  if (isNaN(time.getTime())) {
    return null; // an odd value: show no time rather than "NaN:NaN"
  }
  return clockText(time);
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
  // Show the top debtor's name on the Utang widget? Off unless the owner
  // turns it on (Settings → Safety and data): the home screen is seen by
  // anyone at the counter, and an utang is private.
  const showNames = (await getSetting(db, "widget_show_names")) === "1";
  const perDay = await getSalesPerDay(db, 7); // only days with sales
  const month = monthOf(new Date());
  const monthDays = await getMonthDays(db, month);
  const closedDays = await getClosedDays(db);
  const streak = await getStreak(db); // only READS (getStreakDetails would save)
  const goalText = await getSetting(db, "daily_goal");
  const expiringAll = await getExpiringItems(db); // the same list as the bell's alert
  const lastSale = await getLastSaleToday(db);

  // The soonest 3: only what the widget shows
  const expiring: { id: number; name: string; date: string; left: number }[] = [];
  for (const item of expiringAll.slice(0, 3)) {
    expiring.push({ id: item.product.id, name: item.product.name, date: item.date, left: item.left });
  }

  // The last 7 days, a slot for every day (0 when nothing was sold), so the
  // week strip always has 7 bars with today at the right end
  const week: { day: string; pesos: number }[] = [];
  for (let back = 6; back >= 0; back--) {
    const date = new Date();
    date.setDate(date.getDate() - back);
    const text = localDateText(date);
    let pesos = 0;
    for (const row of perDay) {
      if (row.day === text) {
        pesos = row.pesos;
      }
    }
    week.push({ day: text, pesos: pesos });
  }

  // This month's total = the days added up
  let monthTotal = 0;
  for (const row of monthDays) {
    monthTotal = monthTotal + row.pesos;
  }

  // The first few low stock items: the name, stock and picture
  const lowItems: LowItem[] = [];
  for (const product of low.slice(0, LOW_ITEMS_KEPT)) {
    lowItems.push({
      name: product.name,
      stock: product.stock,
      photo: product.photo !== null ? photoUri(product.photo) : null,
      icon: categoryIcon(product.category),
    });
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
      // Only when names are allowed; otherwise topDebtor stays null and the
      // widget shows just the total and how many people owe
      if (showNames && (topDebtor === null || customer.balance > topDebtor.balance)) {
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
    lastSaleAt: saleClock(lastSale),
    today: localDateText(new Date()),
    week: week,
    month: month,
    monthDays: monthDays,
    monthTotal: monthTotal,
    closedDays: [...closedDays], // a Set → a plain list
    streak: streak,
    goal: goalText !== null ? Number(goalText) || 0 : 0, // Number("abc") is NaN, and NaN || 0 = 0
    hour: new Date().getHours(),
    expiring: expiring,
    expiringCount: expiringAll.length,
  };
}

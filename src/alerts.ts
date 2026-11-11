// The in-app alerts (the 🔔 on Home): things that need attention, worked out
// from what's already saved. No SQL here (that's in db.ts) and no words here
// (each alert carries a translation KEY; the screen turns it into words).
import { SQLiteDatabase } from "expo-sqlite";

import { MIconName } from "@/components/Icon";
import {
  CustomerWithBalance,
  Product,
  getAllDatedRestockBatches,
  getAllProducts,
  getCustomersWithBalance,
  getSalesTotals,
  getSetting,
  getShoppingList,
  getTodayDrawerCount,
} from "@/db";
import { daysSince, localDateText } from "@/dates";
import { formatPeso } from "@/theme";
import { promiseDateLabel, promiseStatus } from "@/promise";
import { daysOld, OLD_UTANG_DAYS } from "@/utang";
import { expiryStatus, nextToExpire } from "@/expiry";

// The exact translation keys (src/i18n/en.ts → alerts), so a typo is an error
type AlertTitleKey =
  | "alerts.soldOutTitle"
  | "alerts.lowTitle"
  | "alerts.expiringTitle"
  | "alerts.overdueTitle"
  | "alerts.promiseTitle"
  | "alerts.shoppingTitle"
  | "alerts.backupNeverTitle"
  | "alerts.backupOldTitle"
  | "alerts.closeTitle";
type AlertMessageKey =
  | "alerts.soldOutMessage"
  | "alerts.lowMessage"
  | "alerts.expiringMessage"
  | "alerts.overdueMessage"
  | "alerts.promiseMessage"
  | "alerts.shoppingMessage"
  | "alerts.backupMessage"
  | "alerts.closeMessage";

export type AppAlert = {
  id: string; // stays the same for the same kind of alert
  icon: MIconName;
  tone: "red" | "orange" | "purple" | "blue" | "green";
  titleKey: AlertTitleKey;
  messageKey: AlertMessageKey;
  params: Record<string, string | number>; // the blanks in the words
  route: string; // where tapping it goes
};

// After this hour, an open (not closed) day with sales gets an alert
const CLOSE_REMINDER_HOUR = 18; // 6 PM

// `loaded` is optional: a screen that already loaded the products / customers
// can hand them in so we don't ask the database for the same thing twice.
export async function getAlerts(
  db: SQLiteDatabase,
  loaded?: { products?: Product[]; customers?: CustomerWithBalance[] }
): Promise<AppAlert[]> {
  const alerts: AppAlert[] = [];

  // 1. Sold out and running low (products that track stock)
  const products = loaded?.products ?? (await getAllProducts(db));
  const soldOut = products.filter((p) => p.trackStock && p.stock === 0);
  const low = products.filter((p) => p.trackStock && p.stock > 0 && p.stock <= p.lowStockLevel);
  if (soldOut.length > 0) {
    alerts.push({
      id: "sold-out",
      icon: "remove-shopping-cart",
      tone: "red",
      titleKey: "alerts.soldOutTitle",
      messageKey: "alerts.soldOutMessage",
      params: { count: soldOut.length, names: soldOut.slice(0, 3).map((p) => p.name).join(", ") },
      route: "/low-stock",
    });
  }
  if (low.length > 0) {
    alerts.push({
      id: "low",
      icon: "warning",
      tone: "orange",
      titleKey: "alerts.lowTitle",
      messageKey: "alerts.lowMessage",
      params: { count: low.length, names: low.slice(0, 3).map((p) => p.name).join(", ") },
      route: "/shopping-list",
    });
  }

  // 1b. Expiring within 7 days, or already expired (pieces still on the shelf)
  const datedBatches = await getAllDatedRestockBatches(db);
  // One entry per product that needs a look: name, date, how many
  const expiring: { productId: number; name: string; date: string; left: number }[] = [];
  for (const product of products) {
    const batches = datedBatches[product.id];
    // (removed products aren't in the list: getAllProducts leaves them out)
    if (batches === undefined || !product.trackStock) {
      continue; // no dates, or a loose item
    }
    const next = nextToExpire(product.stock, batches);
    if (next !== null && expiryStatus(next.date) !== "later") {
      expiring.push({ productId: product.id, name: product.name, date: next.date, left: next.left });
    }
  }
  if (expiring.length > 0) {
    // Soonest first ("2026-11-10" before "2026-11-15" as text)
    expiring.sort((a, b) => (a.date < b.date ? -1 : 1));
    // "3 Yakult (Fri, Nov 20), 2 Tasty bread (Wed, Nov 18)"
    const names: string[] = [];
    for (const item of expiring.slice(0, 3)) {
      names.push(`${item.left} ${item.name} (${promiseDateLabel(item.date)})`);
    }
    // Red if anything has already expired, orange if it's only soon
    let anyExpired = false;
    for (const item of expiring) {
      if (expiryStatus(item.date) === "expired") {
        anyExpired = true;
      }
    }
    alerts.push({
      id: "expiring",
      icon: "event-busy",
      tone: anyExpired ? "red" : "orange",
      titleKey: "alerts.expiringTitle",
      messageKey: "alerts.expiringMessage",
      params: { count: expiring.length, names: names.join(", ") },
      // The soonest one's screen (there's no expiry list screen yet)
      route: `/product/${expiring[0].productId}`,
    });
  }

  // 2. Utang that's been unpaid for 30+ days
  const customers = loaded?.customers ?? (await getCustomersWithBalance(db));
  const overdue = customers.filter(
    (c) => c.balance > 0 && c.unpaidSince !== null && daysOld(c.unpaidSince) > OLD_UTANG_DAYS
  );
  if (overdue.length > 0) {
    let total = 0;
    for (const customer of overdue) {
      total = total + customer.balance;
    }
    alerts.push({
      id: "overdue",
      icon: "menu-book",
      tone: "purple",
      titleKey: "alerts.overdueTitle",
      messageKey: "alerts.overdueMessage",
      params: { count: overdue.length, amount: formatPeso(total), days: OLD_UTANG_DAYS },
      route: "/customers",
    });
  }

  // 2b. Promised to pay today, or the promise day has passed (still owing)
  const promised = customers.filter(
    (c) => c.balance > 0 && c.promiseDate !== null && promiseStatus(c.promiseDate) !== "later"
  );
  if (promised.length > 0) {
    alerts.push({
      id: "promises",
      icon: "event",
      tone: "purple",
      titleKey: "alerts.promiseTitle",
      messageKey: "alerts.promiseMessage",
      params: {
        count: promised.length,
        names: promised
          .slice(0, 3)
          .map((c) => (c.promiseDate !== null && promiseStatus(c.promiseDate) === "today" ? c.name : `${c.name} (${promiseDateLabel(c.promiseDate ?? "")})`))
          .join(", "),
      },
      route: "/customers",
    });
  }

  // 3. Bought on the shopping list, but not in stock yet
  const shopping = await getShoppingList(db);
  const notStocked = shopping.filter((item) => item.checked && !item.stocked && item.productId !== null);
  if (notStocked.length > 0) {
    alerts.push({
      id: "shopping",
      icon: "inventory",
      tone: "blue",
      titleKey: "alerts.shoppingTitle",
      messageKey: "alerts.shoppingMessage",
      params: { count: notStocked.length },
      route: "/shopping-list",
    });
  }

  // 4. No backup for a week (or never)
  const lastBackup = await getSetting(db, "last_backup_at");
  const backupDays = lastBackup === null ? null : daysSince(localDateText(new Date(lastBackup))) - 1;
  if (backupDays === null || backupDays > 7) {
    alerts.push({
      id: "backup",
      icon: "cloud-upload",
      tone: "blue",
      titleKey: backupDays === null ? "alerts.backupNeverTitle" : "alerts.backupOldTitle",
      messageKey: "alerts.backupMessage",
      params: { days: backupDays ?? 0 },
      route: "/backup",
    });
  }

  // 5. Evening, there were sales, and the day isn't closed yet
  if (new Date().getHours() >= CLOSE_REMINDER_HOUR) {
    const today = await getSalesTotals(db, 1);
    const closing = await getTodayDrawerCount(db);
    if (today.sales > 0 && closing === null) {
      alerts.push({
        id: "close",
        icon: "lock-clock",
        tone: "green",
        titleKey: "alerts.closeTitle",
        messageKey: "alerts.closeMessage",
        params: {},
        route: "/today",
      });
    }
  }

  return alerts;
}

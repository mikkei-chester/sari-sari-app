import { Href } from "expo-router";
import { SQLiteDatabase } from "expo-sqlite";

import { getCustomersWithBalance, getLowStockProducts, getSetting } from "@/db";
import { daysSince } from "@/dates";
import { OLD_UTANG_DAYS } from "@/utang";

// "For tomorrow": ONE useful tip on the Day closed shutter, picked from the
// store's real situation (end of day is when there's time to read it).
// Most important first:
//   1. no backup in 7 days (or never): the store's data is at risk
//   2. someone's utang is older than 30 days: the oldest one
//   3. products running low: add them to the shopping list
// Nothing to say = null (no tip). No words here: the shutter turns `kind`
// and `params` into a sentence (src/i18n/en.ts → dayClosed.tip…).

export type TomorrowTip =
  | { kind: "backupNever"; route: Href }
  | { kind: "backup"; days: number; route: Href }
  | { kind: "utang"; name: string; amount: number; days: number; route: Href }
  | { kind: "lowStock"; count: number; route: Href };

const BACKUP_EVERY_DAYS = 7;

export async function pickTomorrowTip(db: SQLiteDatabase): Promise<TomorrowTip | null> {
  // 1. Backup
  const lastBackupAt = await getSetting(db, "last_backup_at");
  if (lastBackupAt === null) {
    return { kind: "backupNever", route: "/backup" };
  }
  // last_backup_at is an ISO time ("2026-11-04T12:30:00.000Z"): days since then
  const backupDays = Math.floor((Date.now() - Date.parse(lastBackupAt)) / (24 * 60 * 60 * 1000));
  if (backupDays >= BACKUP_EVERY_DAYS) {
    return { kind: "backup", days: backupDays, route: "/backup" };
  }

  // 2. The oldest utang over 30 days
  const customers = await getCustomersWithBalance(db);
  let oldest: { id: number; name: string; balance: number; days: number } | null = null;
  for (const customer of customers) {
    if (customer.balance <= 0 || customer.unpaidSince === null) {
      continue;
    }
    // unpaidSince is local time "2026-10-01 14:05:00": the date is its first 10 characters
    const days = daysSince(customer.unpaidSince.slice(0, 10));
    if (days > OLD_UTANG_DAYS && (oldest === null || days > oldest.days)) {
      oldest = { id: customer.id, name: customer.name, balance: customer.balance, days: days };
    }
  }
  if (oldest !== null) {
    return {
      kind: "utang",
      name: oldest.name,
      amount: oldest.balance,
      days: oldest.days,
      route: `/customer/${oldest.id}`,
    };
  }

  // 3. Running low
  const low = await getLowStockProducts(db);
  if (low.length > 0) {
    return { kind: "lowStock", count: low.length, route: "/shopping-list" };
  }
  return null;
}

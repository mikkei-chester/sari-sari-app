// Expiry dates on a restock ("this box of Yakult expires Dec 20"): the quick
// choices in the restock picker. No SQL here (db.ts) and no screen words
// here (they come as translation keys in en.ts → expiry).
import { SQLiteDatabase } from "expo-sqlite";

import { localDateText } from "@/dates";
import { getAllDatedRestockBatches, getAllProducts, getAllPulledBatches } from "@/db";
import type { Product, PulledBatch, RestockBatch } from "@/db";
import { addDays } from "@/promise";

// A date text "2026-12-20" + some months, as date text.
// Jan 31 + 1 month would roll over to Mar 3 in JavaScript, so the day is
// kept inside the month (Jan 31 → Feb 28).
export function addMonths(dateText: string, months: number): string {
  const [year, month, day] = dateText.split("-").map((part) => parseInt(part, 10));
  // Day 0 of the month after = the last day of the month we want
  const lastDay = new Date(year, month - 1 + months + 1, 0).getDate();
  return localDateText(new Date(year, month - 1 + months, Math.min(day, lastDay)));
}

// One quick choice. labelKey = a key in en.ts → expiry.
export type ExpiryChoice = {
  labelKey: "expiry.oneWeek" | "expiry.oneMonth" | "expiry.threeMonths" | "expiry.sixMonths" | "expiry.oneYear";
  date: string;
};

// Short-lived things (bread, Yakult) to long-lived ones (canned goods)
export function expiryChoices(): ExpiryChoice[] {
  const today = localDateText(new Date());
  return [
    { labelKey: "expiry.oneWeek", date: addDays(today, 7) },
    { labelKey: "expiry.oneMonth", date: addMonths(today, 1) },
    { labelKey: "expiry.threeMonths", date: addMonths(today, 3) },
    { labelKey: "expiry.sixMonths", date: addMonths(today, 6) },
    { labelKey: "expiry.oneYear", date: addMonths(today, 12) },
  ];
}

// The batch that expires first, among the pieces still on the shelf
export type NextExpiry = {
  date: string; // "2026-12-20"
  left: number; // pieces from that batch thought to be on the shelf
};

// Which pieces are still on the shelf? We guess that the OLDEST pieces sell
// first (you put the new box behind the old one). So the stock we have now
// is made of the NEWEST deliveries:
//   stock 10, restocks (newest first) 6, 12, 24
//   → all 6 of the newest + 4 of the 12 before it; the 24 are all sold.
// Of those batches, the one with the earliest date is next to expire.
// Pieces already pulled out (pulled) are taken off their delivery first:
// they are no longer on the shelf.
// null = nothing on the shelf has a date.
export function nextToExpire(
  stock: number,
  batchesNewestFirst: RestockBatch[],
  pulled: PulledBatch[]
): NextExpiry | null {
  let stillToPlace = stock; // pieces we haven't matched to a batch yet
  let next: NextExpiry | null = null;
  // A copy of each pull-out ({ ...one }), so counting it down below doesn't
  // change the caller's list
  const stillToTake = pulled.map((one) => ({ ...one }));
  for (const batch of batchesNewestFirst) {
    if (stillToPlace <= 0) {
      break; // every piece on the shelf is placed; older batches are sold out
    }
    let quantity = batch.quantity;
    for (const pull of stillToTake) {
      // same date, and pulled after this delivery came
      if (pull.expiresOn === batch.expiresOn && pull.pulledAt >= batch.restockedAt) {
        const taken = Math.min(quantity, pull.quantity);
        quantity = quantity - taken;
        pull.quantity = pull.quantity - taken;
      }
    }
    // This batch has at most `quantity` pieces on the shelf
    const left = Math.min(quantity, stillToPlace);
    stillToPlace = stillToPlace - left;
    if (batch.expiresOn === null || left === 0) {
      continue; // no date given for this delivery, or all of it was pulled
    }
    // Earlier date wins ("2026-11-30" < "2026-12-20" works as text)
    if (next === null || batch.expiresOn < next.date) {
      next = { date: batch.expiresOn, left: left };
    } else if (batch.expiresOn === next.date) {
      next = { date: next.date, left: next.left + left }; // two deliveries, same date
    }
  }
  return next;
}

// How close is the date? expired = before today, soon = within 7 days
// (today counts as soon), later = more than 7 days away
export type ExpiryStatus = "expired" | "soon" | "later";

export function expiryStatus(dateText: string): ExpiryStatus {
  const today = localDateText(new Date());
  if (dateText < today) {
    return "expired";
  }
  if (dateText <= addDays(today, 7)) {
    return "soon";
  }
  return "later";
}

// The products with pieces that expire within 7 days or already expired,
// soonest first. Used by the bell's alert (src/alerts.ts) and the Expiring
// soon widget, so both always show the same list. Only reads.
export type ExpiringItem = {
  product: Product;
  date: string; // "2026-11-20"
  left: number; // pieces from that batch on the shelf
};

// loadedProducts = the product list if the caller already has it (Home's
// alerts do), so it isn't read twice
export async function getExpiringItems(db: SQLiteDatabase, loadedProducts?: Product[]): Promise<ExpiringItem[]> {
  const products = loadedProducts ?? (await getAllProducts(db));
  const datedBatches = await getAllDatedRestockBatches(db);
  const pulled = await getAllPulledBatches(db);
  const expiring: ExpiringItem[] = [];
  for (const product of products) {
    const batches = datedBatches[product.id];
    // (removed products aren't in the list: getAllProducts leaves them out)
    if (batches === undefined || !product.trackStock) {
      continue; // no dates, or a loose item
    }
    const next = nextToExpire(product.stock, batches, pulled[product.id] ?? []);
    if (next !== null && expiryStatus(next.date) !== "later") {
      expiring.push({ product: product, date: next.date, left: next.left });
    }
  }
  // Soonest first ("2026-11-10" before "2026-11-15" as text)
  expiring.sort((a, b) => (a.date < b.date ? -1 : 1));
  return expiring;
}

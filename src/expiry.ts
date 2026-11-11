// Expiry dates on a restock ("this box of Yakult expires Dec 20"): the quick
// choices in the restock picker. No SQL here (db.ts) and no screen words
// here (they come as translation keys in en.ts → expiry).
import { localDateText } from "@/dates";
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

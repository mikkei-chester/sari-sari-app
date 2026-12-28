// Small utang helpers shared by the Utang list and the customer screen.
// No SQL here (that's in db.ts): only working things out from loaded rows.
import { daysSince } from "@/dates";
import { promiseStatus } from "@/promise";

// After this many days, unpaid utang is highlighted as old
export const OLD_UTANG_DAYS = 30;

// The few things we need from one utang entry
export type UtangEntryLite = {
  id: number;
  amount: number;
  at: string; // local time text, e.g. "2026-10-02 09:15:00"
};

// Which utang entries are still (partly) unpaid?
// Payments pay off the OLDEST utang first, like crossing out lines in a
// notebook from the top. Walk the entries from the oldest: as long as the
// payments cover them, they're paid; the first one they don't fully cover,
// and everything after it, is still unpaid.
// Gives back the unpaid entries, oldest first.
export function findUnpaidEntries(
  entriesOldestFirst: UtangEntryLite[],
  totalPaid: number
): UtangEntryLite[] {
  const unpaid: UtangEntryLite[] = [];
  let paidLeft = totalPaid;
  for (const entry of entriesOldestFirst) {
    if (paidLeft >= entry.amount - 0.005) {
      // Fully covered (0.005 = ignore tiny centavo leftovers from decimals)
      paidLeft = paidLeft - entry.amount;
    } else {
      unpaid.push(entry);
      paidLeft = 0; // whatever was left went into this entry
    }
  }
  return unpaid;
}

// How many whole days old a local time text is (0 = today).
// (Not the same as daysAgo() in dates.ts, which gives back a Date.)
export function daysOld(at: string): number {
  // "2026-10-02 09:15:00" → "2026-10-02"; daysSince counts today as 1
  return daysSince(at.slice(0, 10)) - 1;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-10-18 14:05:00" → "Oct 18" (short, fits on one line)
export function shortDate(at: string): string {
  const month = parseInt(at.slice(5, 7), 10); // "10" → 10
  const day = parseInt(at.slice(8, 10), 10);
  return `${MONTHS[month - 1]} ${day}`;
}

// "2026-10-18 14:05:00" → "2:05 PM" (12-hour, like people say it; "00:26" → "12:26 AM")
export function clockTime(at: string): string {
  const hour24 = parseInt(at.slice(11, 13), 10);
  const minutes = at.slice(14, 16);
  const ampm = hour24 >= 12 ? "PM" : "AM";
  // 0 → 12, 13 → 1, 12 stays 12
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${minutes} ${ampm}`;
}

// Would adding `adding` pesos put this customer over their utang limit?
// No limit (null or 0) → never over.
export function isOverLimit(balance: number, adding: number, limit: number | null): boolean {
  if (limit === null || limit <= 0) {
    return false;
  }
  return balance + adding > limit + 0.005;
}

// A link that opens the phone's SMS app with the number and the text ready.
// encodeURIComponent turns spaces, ₱ and new lines into a safe "%20"-style text.
export function smsLink(phone: string, message: string): string {
  return `sms:${phone}?body=${encodeURIComponent(message)}`;
}

// A small, neutral label about how someone pays, for the OWNER only (the Utang
// list). Never on receipts or reminders, never in Counter Mode.
//   "missed" = they promised a date to pay, it passed, and they still owe
//   "slow"   = they owe, and haven't paid anything for 30+ days
//              (counting from their oldest unpaid utang if they never paid)
//   "good"   = up to date, and they've paid at least as much as they still owe
//   null     = too new to say (nothing or only a little paid, and the utang is recent)
export type PayerBadge = "good" | "slow" | "missed" | null;

export function payerBadge(customer: {
  balance: number;
  paid: number;
  unpaidSince: string | null;
  lastPaidAt: string | null;
  promiseDate: string | null;
}): PayerBadge {
  const owes = customer.balance > 0;
  if (owes && customer.promiseDate !== null && promiseStatus(customer.promiseDate) === "missed") {
    return "missed";
  }
  // Days since their last payment, or since the oldest unpaid utang if they never paid
  const since = customer.lastPaidAt ?? customer.unpaidSince;
  const quietDays = since !== null ? daysOld(since) : 0;
  if (owes && quietDays > OLD_UTANG_DAYS) {
    return "slow";
  }
  // Still owing for utang older than 30 days (the list says "Overdue" in red):
  // a small payment last week doesn't make them a "Good payer". Say nothing.
  if (owes && customer.unpaidSince !== null && daysOld(customer.unpaidSince) > OLD_UTANG_DAYS) {
    return null;
  }
  // Paid at least as much as they still owe (nothing left = always true).
  // Before, ₱5 paid on a ₱20 utang already said "Good payer".
  if (customer.paid > 0 && customer.paid >= customer.balance) {
    return "good";
  }
  return null;
}

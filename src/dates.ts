// Small date helpers shared by the report screens.

// A date as "2026-10-18" in the phone's own time zone (the same as SQLite's 'localtime')
export function localDateText(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0"); // January = 0, so + 1
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// The date `daysAgo` days before today (0 = today)
export function daysAgo(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

// How many days from the date text "2026-10-01" until today, counting both
// (today itself = 1). Used to know how much sales history there is.
export function daysSince(dateText: string): number {
  const [year, month, day] = dateText.split("-").map((part) => parseInt(part, 10));
  const start = new Date(year, month - 1, day); // months start at 0 here too
  const today = new Date();
  today.setHours(0, 0, 0, 0); // midnight, so only whole days count
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((today.getTime() - start.getTime()) / msPerDay) + 1;
}

// How many days a product's selling speed is worked out over: the last 14, or
// fewer if the store's sales history is newer. Low stock and Insights both use
// this, so they say the same thing.
export function speedDaysOf(historyDays: number): number {
  return Math.max(1, Math.min(14, historyDays));
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-10-18" (or with a time after it) → "Oct 18, 2026"
export function dayTitle(at: string): string {
  const month = parseInt(at.slice(5, 7), 10);
  const day = parseInt(at.slice(8, 10), 10);
  return `${MONTHS[month - 1]} ${day}, ${at.slice(0, 4)}`;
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

// "2026-10-18 14:05:00" → "Oct 18, 2026 · 2:05 PM" (popups, sheets, shared records)
export function dayAndTime(at: string): string {
  return `${dayTitle(at)} · ${clockTime(at)}`;
}

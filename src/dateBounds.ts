// Date bounds for SQL queries.
//
// Why this exists: the database saves times in UTC text like "2026-11-09 03:15:42".
// A filter like date(sold_at, 'localtime') >= ... forces SQLite to convert EVERY
// row, so it can't use the index on sold_at. Instead we work out, here in JS,
// the exact UTC text of "local midnight N days ago" and compare the raw column
// to it:  WHERE sold_at >= ?   (fast: the index jumps straight to those rows).

// Pads a number to 2 digits: 5 -> "05"
function twoDigits(n: number): string {
  return String(n).padStart(2, "0");
}

// The UTC text ("YYYY-MM-DD HH:MM:SS") of local midnight, `daysBack` days ago.
// daysBack = 0 -> start of today, 6 -> start of the day 6 days ago.
// Example in the Philippines (UTC+8), today = 2026-11-09, daysBack = 0:
//   local midnight 2026-11-09 00:00 = 2026-11-08 16:00:00 UTC
//   -> "2026-11-08 16:00:00"
export function localDayStartUtc(daysBack: number): string {
  const now = new Date();
  // new Date(year, month, day) is LOCAL midnight. A day number below 1 rolls
  // back into the previous month by itself, and the Date object handles any
  // daylight saving change, so we never add 24 hours by hand.
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysBack);
  return utcText(midnight);
}

// A moment as the database's UTC text "YYYY-MM-DD HH:MM:SS".
// The getUTC... methods read the moment as UTC clock parts.
function utcText(moment: Date): string {
  return (
    `${moment.getUTCFullYear()}-${twoDigits(moment.getUTCMonth() + 1)}-${twoDigits(moment.getUTCDate())} ` +
    `${twoDigits(moment.getUTCHours())}:${twoDigits(moment.getUTCMinutes())}:${twoDigits(moment.getUTCSeconds())}`
  );
}

// A calendar month, written as text like "2026-10" (October 2026).
export type MonthText = string;

// The month a date is in: new Date(2026, 9, 27) -> "2026-10".
// (JS months count from 0, so October is 9: that's why the + 1.)
export function monthOf(date: Date): MonthText {
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}`;
}

// Year and month number out of "2026-10" -> { year: 2026, month: 10 }
export function splitMonth(month: MonthText): { year: number; month: number } {
  const parts = month.split("-");
  return { year: parseInt(parts[0], 10), month: parseInt(parts[1], 10) };
}

// The month before / after: addMonths("2026-01", -1) -> "2025-12".
// new Date() rolls month 0 back into December of the year before by itself.
export function addMonths(month: MonthText, change: number): MonthText {
  const { year, month: m } = splitMonth(month);
  return monthOf(new Date(year, m - 1 + change, 1));
}

// How many days the month has: "2026-02" -> 28.
// Day 0 of the NEXT month = the last day of this one.
export function daysInMonth(month: MonthText): number {
  const { year, month: m } = splitMonth(month);
  return new Date(year, m, 0).getDate();
}

// The UTC text of local midnight on the 1st of the month (start) and on the
// 1st of the month after (end). SQL keeps rows with  col >= start AND col < end,
// so every moment of the month counts once, in Philippine time.
// `upToDay` (optional): stop after that day instead, e.g. 12 -> the 1st to the 12th.
// Used to compare "October so far (12 days)" with September 1–12, not all of September.
export function monthBoundsUtc(month: MonthText, upToDay?: number): { start: string; end: string } {
  const { year, month: m } = splitMonth(month);
  const start = utcText(new Date(year, m - 1, 1));
  if (upToDay === undefined) {
    return { start: start, end: utcText(new Date(year, m, 1)) };
  }
  // Never past the month's last day: Feb has no 31st (new Date would roll into March)
  const lastDay = Math.min(upToDay, daysInMonth(month));
  // Midnight at the START of the next day = the end of `lastDay`
  return { start: start, end: utcText(new Date(year, m - 1, lastDay + 1)) };
}

// The bound for "the last `days` days, today included" (days = 1 -> today only,
// 7 -> today and the 6 days before). Same meaning as periodStart(days) in db.ts.
export function periodStartUtc(days: number): string {
  return localDayStartUtc(days - 1);
}

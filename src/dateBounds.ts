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
  // The getUTC... methods read that same moment as UTC clock parts
  return (
    `${midnight.getUTCFullYear()}-${twoDigits(midnight.getUTCMonth() + 1)}-${twoDigits(midnight.getUTCDate())} ` +
    `${twoDigits(midnight.getUTCHours())}:${twoDigits(midnight.getUTCMinutes())}:${twoDigits(midnight.getUTCSeconds())}`
  );
}

// The bound for "the last `days` days, today included" (days = 1 -> today only,
// 7 -> today and the 6 days before). Same meaning as periodStart(days) in db.ts.
export function periodStartUtc(days: number): string {
  return localDayStartUtc(days - 1);
}

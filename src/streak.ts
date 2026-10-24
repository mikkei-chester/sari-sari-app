// The selling streak: how many store days in a row Sarry was used to sell.
// Kind on purpose (Mikkei: rewarding, not nagging):
//   - a day counts when there was at least one sale
//   - TODAY only counts once you've sold (before that, the streak is still
//     yesterday's: it never shows 0 just because it's morning)
//   - days the store was closed (Sarado muna) are skipped: a planned day
//     off never breaks it
import { SQLiteDatabase } from "expo-sqlite";

import { getClosedDays } from "@/closed";
import { localDateText } from "@/dates";

// Streaks Sarry celebrates (once each, on the day they're reached)
export const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100, 200, 365];

// The days (as "2026-10-24") with at least one sale, in the last ~400 days
async function getSaleDays(db: SQLiteDatabase): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ day: string }>(
    `SELECT DISTINCT date(sold_at, 'localtime') AS day
     FROM sales
     WHERE date(sold_at, 'localtime') >= date('now', 'localtime', '-400 days')`
  );
  // A Set: a list where "is this day in it?" is instant
  return new Set(rows.map((row) => row.day));
}

export async function getStreak(db: SQLiteDatabase): Promise<number> {
  const saleDays = await getSaleDays(db);
  const closedDays = await getClosedDays(db);
  const day = new Date();
  // Nothing sold yet today: start counting from yesterday
  if (!saleDays.has(localDateText(day))) {
    day.setDate(day.getDate() - 1);
  }
  let count = 0;
  for (let i = 0; i < 400; i++) {
    const text = localDateText(day);
    if (saleDays.has(text)) {
      count = count + 1;
    } else if (!closedDays.has(text)) {
      break; // an open day with no sales: the streak stops here
    }
    // (a closed day: skipped, neither counted nor breaking)
    day.setDate(day.getDate() - 1);
  }
  return count;
}

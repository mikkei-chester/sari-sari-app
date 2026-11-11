// The selling streak: how many store days in a row Sarry was used to sell.
// Kind on purpose (Mikkei: rewarding, not nagging):
//   - a day counts when there was at least one sale
//   - TODAY only counts once you've sold (before that, the streak is still
//     yesterday's: it never shows 0 just because it's morning)
//   - days the store was closed (Sarado muna) are skipped: a planned day
//     off never breaks it
import { SQLiteDatabase } from "expo-sqlite";

import { getClosedDays } from "@/closed";
import { localDayStartUtc } from "@/dateBounds";
import { localDateText } from "@/dates";
import { getSetting, setSetting, TEST_PRODUCT_MARK } from "@/db";

// Streaks Sarry celebrates (once each, on the day they're reached)
// Five on purpose: fewer badges read faster. 3 and 7 are the first week,
// 30 is a month, 100 and 365 are the big ones.
export const STREAK_MILESTONES = [3, 7, 30, 100, 365];

// The days (as "2026-10-24") with at least one sale, in the last ~400 days
async function getSaleDays(db: SQLiteDatabase): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ day: string }>(
    `SELECT DISTINCT date(sold_at, 'localtime') AS day
     FROM sales
     WHERE sold_at >= ?
       AND product_id NOT IN (SELECT id FROM products WHERE other_names = ?)`,
    localDayStartUtc(400), // raw column vs a bound, so the sold_at index is used
    TEST_PRODUCT_MARK // the Speed test's made-up sales aren't real store days
  );
  // A Set: a list where "is this day in it?" is instant
  return new Set(rows.map((row) => row.day));
}

// Counts store days in a row, going back from `start`. A closed day is
// skipped: neither counted nor breaking.
function countBack(start: Date, saleDays: Set<string>, closedDays: Set<string>): number {
  const day = new Date(start);
  let count = 0;
  for (let i = 0; i < 400; i++) {
    const text = localDateText(day);
    if (saleDays.has(text)) {
      count = count + 1;
    } else if (!closedDays.has(text)) {
      break; // an open day with no sales: the streak stops here
    }
    day.setDate(day.getDate() - 1);
  }
  return count;
}

export async function getStreak(db: SQLiteDatabase): Promise<number> {
  const saleDays = await getSaleDays(db);
  const closedDays = await getClosedDays(db);
  const day = new Date();
  // Nothing sold yet today: start counting from yesterday
  if (!saleDays.has(localDateText(day))) {
    day.setDate(day.getDate() - 1);
  }
  return countBack(day, saleDays, closedDays);
}

// The next milestone after this streak (null = past them all)
export function nextMilestone(current: number): number | null {
  for (const milestone of STREAK_MILESTONES) {
    if (milestone > current) {
      return milestone;
    }
  }
  return null;
}

export type StreakDetails = {
  current: number;
  best: number; // the longest ever; badges are earned from it, so they stay
  saleDays: Set<string>;
  closedDays: Set<string>;
  firstSaleDay: string | null; // the calendar doesn't go back before it
};

// Everything for the streak page. The best is also saved (setting
// "streak_record"; the older "streak_best" could hold a number from the Speed
// test's made-up sales, so it isn't used), so it never drops: only the newest closed days are kept, so
// working it out again later could give a lower number.
export async function getStreakDetails(db: SQLiteDatabase): Promise<StreakDetails> {
  const rows = await db.getAllAsync<{ day: string }>(
    `SELECT DISTINCT date(sold_at, 'localtime') AS day
     FROM sales
     WHERE product_id NOT IN (SELECT id FROM products WHERE other_names = ?)
     ORDER BY day`,
    TEST_PRODUCT_MARK
  );
  const saleDays = new Set(rows.map((row) => row.day));
  const closedDays = await getClosedDays(db);
  const current = await getStreak(db);

  // Walk from the first sale to today, keeping the longest run
  const firstSaleDay = rows.length > 0 ? rows[0].day : null;
  let best = current;
  if (firstSaleDay !== null) {
    const today = localDateText(new Date());
    const day = new Date(firstSaleDay + "T00:00:00"); // local midnight
    let run = 0;
    while (localDateText(day) <= today) {
      const text = localDateText(day);
      if (saleDays.has(text)) {
        run = run + 1;
        best = Math.max(best, run);
      } else if (!closedDays.has(text) && text !== today) {
        run = 0; // (today isn't over yet: it can't break anything)
      }
      day.setDate(day.getDate() + 1);
    }
  }
  const saved = Number((await getSetting(db, "streak_record")) ?? "0");
  if (best > saved) {
    await setSetting(db, "streak_record", String(best));
  } else {
    best = saved;
  }
  return { current, best, saleDays, closedDays, firstSaleDay };
}

// Open days with no sales right before today would break a streak. Maybe the
// store was closed and nobody marked it: Home asks, once a day. null = nothing
// to ask. Looks back at most a week; longer than that, the streak has ended.
export type MissedDays = {
  from: string;
  to: string;
  count: number; // how many days
  streak: number; // the streak that continues if they were closed
};

export async function getMissedDaysToAsk(db: SQLiteDatabase): Promise<MissedDays | null> {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const to = localDateText(yesterday);
  if ((await getSetting(db, "streak_asked")) === to) {
    return null; // already checked today
  }
  // Checked once a day, whatever the answer: yesterday's sales can't change now
  await setSetting(db, "streak_asked", to);
  const saleDays = await getSaleDays(db);
  const closedDays = await getClosedDays(db);

  const day = new Date(yesterday);
  const missed: string[] = [];
  for (let i = 0; i < 8; i++) {
    const text = localDateText(day);
    if (saleDays.has(text)) {
      break;
    }
    if (!closedDays.has(text)) {
      missed.push(text);
    }
    day.setDate(day.getDate() - 1);
  }
  if (missed.length === 0 || missed.length > 7) {
    return null;
  }
  const streak = countBack(day, saleDays, closedDays);
  if (streak < 2) {
    return null;
  }
  return { from: missed[missed.length - 1], to: to, count: missed.length, streak: streak };
}

// "Sarado muna": the store is closed for a while (an event, a trip, a fiesta).
// While closed: phone reminders pause, Home shows a calm banner, and there's a
// ready message for the suki. It opens again by itself after the last day.
// Saved in settings: "closed_until" = the LAST closed day ("2026-10-27"),
// or "open-ended" when there's no end date. Not set = open.
import { SQLiteDatabase } from "expo-sqlite";

import { localDateText } from "@/dates";
import { getSetting, setSetting } from "@/db";

export const OPEN_ENDED = "open-ended";

export type ClosedState = {
  closed: boolean;
  until: string | null; // the last closed day, or null = no end date
};

// The day `days` days from today, as "2026-10-27"
export function dayFromToday(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return localDateText(date);
}

// Is the store closed? Past the last closed day → open it again by itself.
export async function getClosedState(db: SQLiteDatabase): Promise<ClosedState> {
  const saved = await getSetting(db, "closed_until");
  if (saved === null) {
    return { closed: false, until: null };
  }
  if (saved === OPEN_ENDED) {
    await rememberClosedToday(db);
    return { closed: true, until: null };
  }
  // "2026-10-27" < "2026-10-28": dates written this way compare like words
  if (saved < localDateText(new Date())) {
    await setSetting(db, "closed_until", null);
    return { closed: false, until: null };
  }
  await rememberClosedToday(db);
  return { closed: true, until: saved };
}

// The closed days are kept (setting "closed_days", e.g. "2026-10-25,2026-10-26")
// so the selling streak can skip them. The newest 120 are enough.
async function rememberClosedToday(db: SQLiteDatabase) {
  const today = localDateText(new Date());
  const days = await getClosedDays(db);
  if (!days.has(today)) {
    const list = [...days, today].sort().slice(-120);
    await setSetting(db, "closed_days", list.join(","));
  }
}

export async function getClosedDays(db: SQLiteDatabase): Promise<Set<string>> {
  const saved = await getSetting(db, "closed_days");
  return new Set(saved !== null && saved !== "" ? saved.split(",") : []);
}

// Add the days from `from` to `to` (both included) to the closed days
export async function rememberClosedDays(db: SQLiteDatabase, from: string, to: string) {
  const days = await getClosedDays(db);
  const day = new Date(from + "T00:00:00"); // local midnight of that day
  for (let i = 0; i < 400 && localDateText(day) <= to; i++) {
    days.add(localDateText(day));
    day.setDate(day.getDate() + 1);
  }
  const list = [...days].sort().slice(-120);
  await setSetting(db, "closed_days", list.join(","));
}

// One past day, marked closed or not (the streak page's calendar)
export async function setDayClosed(db: SQLiteDatabase, day: string, closed: boolean) {
  const days = await getClosedDays(db);
  if (closed) {
    days.add(day);
  } else {
    days.delete(day);
  }
  const list = [...days].sort().slice(-120);
  await setSetting(db, "closed_days", list.join(","));
}

// Close the store until (and including) `until`, or with no end date (null).
// With an end date, all those days are remembered right away (even if the
// app isn't opened on them); "until I open" remembers them when it opens.
export async function closeStore(db: SQLiteDatabase, until: string | null) {
  const today = localDateText(new Date());
  await setSetting(db, "closed_until", until ?? OPEN_ENDED);
  await setSetting(db, "closed_from", today);
  if (until !== null) {
    await rememberClosedDays(db, today, until);
  }
}

// Open again. The days it was closed (up to yesterday) are remembered, so the
// selling streak skips them. Today and later are taken off the list: closed
// until Friday but opened on Wednesday = Wednesday to Friday are normal days.
export async function openStore(db: SQLiteDatabase) {
  const from = await getSetting(db, "closed_from");
  if (from !== null) {
    await rememberClosedDays(db, from, dayFromToday(-1));
  }
  const today = localDateText(new Date());
  const pastDays = [...(await getClosedDays(db))].filter((day) => day < today);
  await setSetting(db, "closed_days", pastDays.join(","));
  await setSetting(db, "closed_until", null);
  await setSetting(db, "closed_from", null);
}

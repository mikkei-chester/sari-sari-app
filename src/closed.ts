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
    return { closed: true, until: null };
  }
  // "2026-10-27" < "2026-10-28": dates written this way compare like words
  if (saved < localDateText(new Date())) {
    await setSetting(db, "closed_until", null);
    return { closed: false, until: null };
  }
  return { closed: true, until: saved };
}

// Close the store until (and including) `until`, or with no end date (null)
export async function closeStore(db: SQLiteDatabase, until: string | null) {
  await setSetting(db, "closed_until", until ?? OPEN_ENDED);
}

export async function openStore(db: SQLiteDatabase) {
  await setSetting(db, "closed_until", null);
}

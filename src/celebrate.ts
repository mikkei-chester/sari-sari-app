// Sarry's celebrations (D): after a sale, is today special? First sale of
// the day, the 10th / 25th / 50th / 100th sale, or the daily goal reached.
// Each one is celebrated ONCE a day (saved in settings).
// The <Celebration /> overlay (in the root layout) listens with
// onCelebrate(); any screen calls afterSale(db) after selling.
import { SQLiteDatabase } from "expo-sqlite";

import { localDateText } from "@/dates";
import { getSalesTotals, getSetting, setSetting } from "@/db";
import { getStreak, STREAK_MILESTONES } from "@/streak";
import { formatPeso } from "@/theme";
import { refreshWidgetSoon } from "@/widget/widget";

export type CelebrationKind = "firstSale" | "milestone" | "goal" | "streak";

export type Celebration = {
  kind: CelebrationKind;
  params: Record<string, string | number>; // the blanks in the words
};

// One listener at a time: the overlay. A plain variable outside components.
let listener: ((celebration: Celebration) => void) | null = null;

// The overlay starts listening; the function it gets back stops it
export function onCelebrate(callback: (celebration: Celebration) => void): () => void {
  listener = callback;
  return () => {
    if (listener === callback) {
      listener = null;
    }
  };
}

const MILESTONES = [10, 25, 50, 100];

// Sarry Dev only (the button on the streak page): play a streak celebration
// without waiting for the days. It saves nothing, so the real one still comes.
export function previewStreakCelebration(count: number) {
  if (listener !== null) {
    listener({ kind: "streak", params: { count } });
  }
}

// Call after a sale (no await needed: it never blocks selling)
export async function afterSale(db: SQLiteDatabase) {
  // The home screen widgets show the new total a few seconds later
  refreshWidgetSoon(db);
  try {
    if (listener === null) {
      return;
    }
    const today = localDateText(new Date());
    const totals = await getSalesTotals(db, 1);

    // 1. The daily goal (the biggest one, so it wins)
    const goalText = await getSetting(db, "daily_goal");
    const goal = goalText !== null ? Number(goalText) : 0;
    if (goal > 0 && totals.pesos >= goal && (await getSetting(db, "celebrated_goal")) !== today) {
      await setSetting(db, "celebrated_goal", today);
      listener({ kind: "goal", params: { amount: formatPeso(totals.pesos) } });
      return;
    }

    // 2. The 10th, 25th, 50th, 100th sale of the day
    if (MILESTONES.includes(totals.sales)) {
      const mark = `${today}:${totals.sales}`;
      if ((await getSetting(db, "celebrated_milestone")) !== mark) {
        await setSetting(db, "celebrated_milestone", mark);
        listener({ kind: "milestone", params: { count: totals.sales } });
        return;
      }
    }

    // 3. The first sale of the day: maybe it made a streak milestone (3, 7,
    // 14, 30… days in a row), which is the bigger news that day
    if (totals.sales >= 1 && (await getSetting(db, "celebrated_streak")) !== today) {
      const streak = await getStreak(db);
      if (STREAK_MILESTONES.includes(streak)) {
        await setSetting(db, "celebrated_streak", today);
        await setSetting(db, "celebrated_first", today); // this one says it all
        listener({ kind: "streak", params: { count: streak } });
        return;
      }
    }

    // 4. The first sale of the day
    if (totals.sales >= 1 && (await getSetting(db, "celebrated_first")) !== today) {
      await setSetting(db, "celebrated_first", today);
      listener({ kind: "firstSale", params: { amount: formatPeso(totals.pesos) } });
    }
  } catch (error) {
    console.log("Couldn't check for a celebration:", error); // never stop a sale over this
  }
}

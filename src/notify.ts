// Phone notifications for the OWNER (Mikkei picked: low stock, close the
// day, backup). All local: scheduled on this phone, no internet, no server.
//
// A scheduled notification's words are fixed when it's scheduled, so
// planReminders(db) cancels them all and plans them again with TODAY's
// numbers every time Sarry opens (Home calls it). Off by default: Settings →
// Reminders turns each one on (and Android asks to allow notifications once).
import { isRunningInExpoGo } from "expo";
// "import type" = only the TYPES, no code is loaded by this line
import type * as NotificationsModule from "expo-notifications";
import { SQLiteDatabase } from "expo-sqlite";
import { Platform } from "react-native";

import { getClosedState } from "@/closed";
import { daysSince, localDateText } from "@/dates";
import { getAllProducts, getBestSeller, getSalesTotals, getSetting } from "@/db";
import { getStreak } from "@/streak";
import { formatPeso } from "@/theme";
import i18n from "@/i18n";

// Expo Go (SDK 53+) is missing a part of expo-notifications, and just LOADING
// it crashes the app ("Cannot find native module 'ExpoTopicSubscriptionModule'").
// So in Expo Go we don't load it at all (null), and reminders quietly do
// nothing. The installed app (the APK) loads it normally.
// require() = load a library while the app runs, only when we ask.
export const Notifications: typeof NotificationsModule | null = isRunningInExpoGo()
  ? null
  : require("expo-notifications");

const CHANNEL = "reminders";
export const LOW_TIMES = [6, 7, 8, 9, 10]; // the morning choices in Settings (6–10 AM)
export const DEFAULT_LOW_HOUR = 8; // before the store gets busy
const BACKUP_HOUR = 10; // 10:00 AM
const WEEKLY_DAY = 1; // Sunday (expo-notifications counts 1 = Sunday … 7 = Saturday)
const WEEKLY_HOUR = 19; // 7 PM, after the day's selling
const BACKUP_AFTER_DAYS = 7;
export const CLOSE_TIMES = [18, 19, 20, 21]; // the choices in Settings (6–9 PM)
export const DEFAULT_CLOSE_HOUR = 19;

// While Sarry is open, still show a notification as a banner
if (Notifications !== null) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

// Ask Android for permission (once; later it just answers). true = allowed.
export async function allowNotifications(): Promise<boolean> {
  if (Notifications === null) {
    return false; // Expo Go: see the note at the top
  }
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: "Sarry reminders",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) {
    return true;
  }
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

// One daily reminder at hour:00, with a screen to open when it's tapped
async function daily(title: string, body: string, hour: number, route: string) {
  if (Notifications === null) {
    return;
  }
  await Notifications.scheduleNotificationAsync({
    content: { title: title, body: body, data: { route: route } },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: hour,
      minute: 0,
      channelId: CHANNEL,
    },
  });
}

// The weekly summary: every Sunday at 7 PM
async function weekly(title: string, body: string, route: string) {
  if (Notifications === null) {
    return;
  }
  await Notifications.scheduleNotificationAsync({
    content: { title: title, body: body, data: { route: route } },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: WEEKLY_DAY,
      hour: WEEKLY_HOUR,
      minute: 0,
      channelId: CHANNEL,
    },
  });
}

// Cancel everything, then plan what's switched on, with today's numbers
export async function planReminders(db: SQLiteDatabase) {
  if (Notifications === null) {
    return; // Expo Go: see the note at the top
  }
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    // Sarado muna: no reminders while the store is closed
    if ((await getClosedState(db)).closed) {
      return;
    }
    const lowOn = (await getSetting(db, "notif_low")) === "1";
    const closeOn = (await getSetting(db, "notif_close")) === "1";
    const backupOn = (await getSetting(db, "notif_backup")) === "1";
    const weeklyOn = (await getSetting(db, "notif_weekly")) === "1";
    if (!lowOn && !closeOn && !backupOn && !weeklyOn) {
      return;
    }
    const permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) {
      return; // not allowed: nothing would show anyway
    }
    const t = i18n.t.bind(i18n);

    // 1. Low stock, every morning (only while something IS low)
    if (lowOn) {
      const products = await getAllProducts(db);
      const low = products.filter((p) => p.trackStock && p.stock <= p.lowStockLevel);
      if (low.length > 0) {
        const names = low.slice(0, 3).map((p) => p.name).join(", ");
        const savedLow = Number(await getSetting(db, "notif_low_hour"));
        const lowHour = LOW_TIMES.includes(savedLow) ? savedLow : DEFAULT_LOW_HOUR;
        await daily(t("notify.lowTitle", { count: low.length }), t("notify.lowBody", { names: names }), lowHour, "/low-stock");
      }
    }

    // 2. Close the day, every evening at the chosen hour
    if (closeOn) {
      const saved = Number(await getSetting(db, "notif_close_hour"));
      const hour = CLOSE_TIMES.includes(saved) ? saved : DEFAULT_CLOSE_HOUR;
      await daily(t("notify.closeTitle"), t("notify.closeBody"), hour, "/today");
    }

    // 3. Backup: only when none was SENT for a week (or never)
    if (backupOn) {
      const last = await getSetting(db, "last_backup_at");
      const days = last !== null ? daysSince(localDateText(new Date(last))) - 1 : null;
      if (days === null || days >= BACKUP_AFTER_DAYS) {
        const body = days === null ? t("notify.backupNever") : t("notify.backupBody", { count: days });
        await daily(t("notify.backupTitle"), body, BACKUP_HOUR, "/backup");
      }
    }

    // 4. Sunday evening: the week in one line (sales, best seller, streak).
    // Its words are fixed when planned, and Sarry plans again every time she
    // opens, so the numbers are as fresh as the last time the app was used.
    if (weeklyOn) {
      const week = await getSalesTotals(db, 7);
      const best = await getBestSeller(db, 7);
      const streak = await getStreak(db);
      const parts = [t("notify.weeklySales", { amount: formatPeso(week.pesos) })];
      if (best !== null) {
        parts.push(t("notify.weeklyBest", { name: best }));
      }
      if (streak >= 2) {
        parts.push(t("notify.weeklyStreak", { count: streak }));
      }
      await weekly(t("notify.weeklyTitle"), parts.join(" · "), "/today");
    }
  } catch (error) {
    console.log("Couldn't plan the reminders:", error); // never break the app over this
  }
}

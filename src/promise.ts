// Promise-to-pay dates ("Babayaran sa Biyernes"): the quick choices, how a
// promise stands today, and its date as words. No SQL here (db.ts) and no
// screen words here (they come as translation keys).
import { localDateText } from "@/dates";

// A date text "2026-10-25" → a Date at local midnight
function toDate(dateText: string): Date {
  const [year, month, day] = dateText.split("-").map((part) => parseInt(part, 10));
  return new Date(year, month - 1, day); // months count from 0
}

// A date + some days, as date text
export function addDays(dateText: string, days: number): string {
  const date = toDate(dateText);
  date.setDate(date.getDate() + days); // JavaScript rolls over months by itself
  return localDateText(date);
}

// "Fri, Oct 25", with the year when it isn't this year: "Thu, Dec 18, 2025"
export function promiseDateLabel(dateText: string): string {
  const date = toDate(dateText);
  const otherYear = date.getFullYear() !== new Date().getFullYear();
  return date.toLocaleDateString("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: otherYear ? "numeric" : undefined,
  });
}

// today = the day itself, missed = before today, later = after today
export type PromiseStatus = "missed" | "today" | "later";

export function promiseStatus(dateText: string): PromiseStatus {
  const today = localDateText(new Date());
  // "2026-10-24" < "2026-10-25" works as text, because of the fixed format
  if (dateText < today) {
    return "missed";
  }
  if (dateText === today) {
    return "today";
  }
  return "later";
}

// The quick choices in the promise sheet. labelKey = a key in en.ts → promise.
export type PromiseChoice = {
  labelKey: "promise.tomorrow" | "promise.friday" | "promise.fifteenth" | "promise.thirtieth" | "promise.nextWeek";
  date: string;
};

export function promiseChoices(): PromiseChoice[] {
  const today = new Date();
  const todayText = localDateText(today);

  // The next Friday after today (getDay(): Sunday 0 … Friday 5)
  const daysToFriday = ((5 - today.getDay() + 7) % 7) || 7;

  // The next 15th and the next 30th (or the month's last day): paydays
  function nextDayOfMonth(day: number): string {
    const candidate = new Date(today.getFullYear(), today.getMonth(), 1);
    for (let i = 0; i < 2; i++) {
      const lastDay = new Date(candidate.getFullYear(), candidate.getMonth() + 1, 0).getDate();
      const date = new Date(candidate.getFullYear(), candidate.getMonth(), Math.min(day, lastDay));
      if (localDateText(date) > todayText) {
        return localDateText(date);
      }
      candidate.setMonth(candidate.getMonth() + 1); // try next month
    }
    return addDays(todayText, 15);
  }

  return [
    { labelKey: "promise.tomorrow", date: addDays(todayText, 1) },
    { labelKey: "promise.friday", date: addDays(todayText, daysToFriday) },
    { labelKey: "promise.fifteenth", date: nextDayOfMonth(15) },
    { labelKey: "promise.thirtieth", date: nextDayOfMonth(30) },
    { labelKey: "promise.nextWeek", date: addDays(todayText, 7) },
  ];
}

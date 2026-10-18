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

import { Bar } from "@/components/BarChart";

// Busy hours for the Report and Insights: sales counted per 2-hour block from
// 6 AM to 10 PM, the busiest block marked. Both screens use this, so they show
// the same chart. (One bar per hour was 17 thin bars, too many to read.)
const FIRST_HOUR = 6;
const LAST_HOUR = 22;
const BLOCK_HOURS = 2;

export function busyHourBars(perHour: { hour: number; sales: number }[]): Bar[] {
  const bars: Bar[] = [];
  let best = 0;
  let bestIndex = -1;
  for (let start = FIRST_HOUR; start < LAST_HOUR; start = start + BLOCK_HOURS) {
    let count = 0;
    for (const row of perHour) {
      if (row.hour >= start && row.hour < start + BLOCK_HOURS) {
        count = count + row.sales;
      }
    }
    // "6a", "8a", … "12p", "2p", …
    const shown = start > 12 ? start - 12 : start;
    bars.push({ label: `${shown}${start < 12 ? "a" : "p"}`, value: count });
    if (count > best) {
      best = count;
      bestIndex = bars.length - 1;
    }
  }
  if (bestIndex >= 0) {
    bars[bestIndex].highlight = true; // the busiest block in the strong color
  }
  return bars;
}

// The busiest block in words, e.g. "12–2 PM" or "10 AM–12 PM". null = no sales.
export function busiestRange(bars: Bar[]): string | null {
  const index = bars.findIndex((bar) => bar.highlight === true);
  if (index < 0) {
    return null;
  }
  const start = FIRST_HOUR + index * BLOCK_HOURS;
  const end = start + BLOCK_HOURS;
  const period = (hour: number) => (hour < 12 ? "AM" : "PM");
  const twelve = (hour: number) => (hour > 12 ? hour - 12 : hour);
  if (period(start) === period(end)) {
    return `${twelve(start)}–${twelve(end)} ${period(end)}`;
  }
  return `${twelve(start)} ${period(start)}–${twelve(end)} ${period(end)}`;
}

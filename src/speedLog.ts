// Speed log: how long the slow-ish things took (Home loading, a sale, a
// Snap), so we know what's slow on a real phone instead of guessing.
// More → Speed test shows them. It also works in the real app (the real APK
// is several times faster than Sarry Dev, so its numbers are the ones that
// count).
//
// Kept in memory only: it starts empty every time the app opens, and that's
// fine for a quick test.

// What was measured. A fixed list (not any text) so the screen can show a
// translated name for each one.
export type SpeedKind = "home" | "more" | "report" | "insights" | "homeSale" | "snapTap";

export type SpeedEntry = {
  kind: SpeedKind;
  ms: number; // how long it took, in milliseconds (1000 ms = 1 second)
  at: number; // when (Date.now())
};

// One line per kind on the Speed test screen
export type SpeedSummary = {
  kind: SpeedKind;
  count: number;
  last: number;
  average: number;
  slowest: number;
};

const MAX_ENTRIES = 200; // the newest 200 are kept

let entries: SpeedEntry[] = [];

// Write one time down (and in the Expo terminal, like before)
export function logSpeed(kind: SpeedKind, ms: number) {
  console.log(`Speed: ${kind} ${ms} ms`);
  entries.push({ kind: kind, ms: ms, at: Date.now() });
  while (entries.length > MAX_ENTRIES) {
    entries.shift(); // removes the oldest
  }
}

// Newest first
export function getSpeedLog(): SpeedEntry[] {
  return [...entries].reverse();
}

export function clearSpeedLog() {
  entries = [];
}

// For each kind that has times: how many, the last one, the average, the slowest
export function getSpeedSummary(): SpeedSummary[] {
  const byKind: Record<string, SpeedEntry[]> = {};
  for (const entry of entries) {
    if (byKind[entry.kind] === undefined) {
      byKind[entry.kind] = [];
    }
    byKind[entry.kind].push(entry);
  }
  const summaries: SpeedSummary[] = [];
  for (const kind of Object.keys(byKind)) {
    const list = byKind[kind];
    let total = 0;
    let slowest = 0;
    for (const entry of list) {
      total = total + entry.ms;
      slowest = Math.max(slowest, entry.ms);
    }
    summaries.push({
      kind: kind as SpeedKind,
      count: list.length,
      last: list[list.length - 1].ms,
      average: Math.round(total / list.length),
      slowest: slowest,
    });
  }
  return summaries;
}

// What Sarry the mascot says: the greeting by time of day, her friendly
// lines when tapped, and her tips. Only translation KEYS here (the words are
// in src/i18n/en.ts → sarry); screens turn them into words with t().

// "Magandang umaga / hapon / gabi" by the phone's clock
export function greetingKey(): "sarry.morning" | "sarry.afternoon" | "sarry.evening" {
  const hour = new Date().getHours();
  if (hour < 12) {
    return "sarry.morning";
  }
  if (hour < 18) {
    return "sarry.afternoon";
  }
  return "sarry.evening";
}

// The second line under the greeting, also by time of day
export function greetingLineKey(): "sarry.morningLine" | "sarry.afternoonLine" | "sarry.eveningLine" {
  const hour = new Date().getHours();
  if (hour < 12) {
    return "sarry.morningLine";
  }
  if (hour < 18) {
    return "sarry.afternoonLine";
  }
  return "sarry.eveningLine";
}

// What she says when tapped (one at random)
const LINES = [
  "sarry.line1",
  "sarry.line2",
  "sarry.line3",
  "sarry.line4",
  "sarry.line5",
  "sarry.line6",
  "sarry.line7",
  "sarry.line8",
] as const;

// Her tips (the greeting on Home shows one when tapped)
const TIPS = [
  "sarry.tip1",
  "sarry.tip2",
  "sarry.tip3",
  "sarry.tip4",
  "sarry.tip5",
  "sarry.tip6",
  "sarry.tip7",
  "sarry.tip8",
] as const;

// `(typeof LINES)[number]` = "any one of the texts in LINES" (a TypeScript
// trick: the type follows the list, so a new line is typed automatically)
export type SarryLineKey = (typeof LINES)[number];
export type SarryTipKey = (typeof TIPS)[number];

// A random one, but never the same as the last one (so a second tap changes it)
function pickNew<T>(list: readonly T[], last: T | null): T {
  let pick = list[Math.floor(Math.random() * list.length)];
  if (pick === last && list.length > 1) {
    pick = list[(list.indexOf(pick) + 1) % list.length];
  }
  return pick;
}

export function randomLineKey(last: SarryLineKey | null): SarryLineKey {
  return pickNew(LINES, last);
}

export function randomTipKey(last: SarryTipKey | null): SarryTipKey {
  return pickNew(TIPS, last);
}

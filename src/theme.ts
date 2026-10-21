// All the app's colors and shared looks in ONE place. Screens use
// `colors.green` instead of writing "#2e7d32" themselves, so every screen
// matches, and changing a color here changes it everywhere.
// Design rules: vault/06 Reference/Design Brief.md (green brand, warm light
// background, soft cards, true dark mode in dark grey, bigger text).
//
// There are TWO color sets with the same names: light and dark. A screen gets
// the one in use from the useTheme() hook (src/useTheme.tsx), so the same
// `colors.card` is white in light mode and dark grey in dark mode.

export const lightColors = {
  // Main colors, each with a job
  green: "#1b7f4b", // selling, money coming in, the app's main color
  blue: "#1e6fd9", // normal actions (open, scan, restock, save)
  red: "#d93636", // low stock, short, remove
  darkRed: "#c0392b", // expenses (money going out)
  purple: "#7b3fb8", // utang
  orange: "#e8710a", // cash in the drawer, closing the day
  yellow: "#f6b93b", // warm accent (highlights, the Today card's numbers)

  // Light backgrounds for boxes and icon circles, matching the main colors
  greenBg: "#e8f5ee",
  blueBg: "#ebf3fd",
  redBg: "#fdebeb",
  purpleBg: "#f3eafd",
  yellowBg: "#fef8ec",
  greyBg: "#eef0ef",

  // Text
  text: "#191c1b", // normal text (almost black)
  textSoft: "#5e6360", // less important text
  textMuted: "#7d8380", // small hints, labels

  // Lines, borders, the rest
  border: "#e8e5dd", // card outlines, text box borders
  divider: "#ece9e2", // lines between list rows
  dividerLight: "#f1eee8",
  disabled: "#b9c0bc", // grey buttons that can't be pressed
  white: "#fff", // text and icons ON a colored button (stays white in dark mode)
  black: "#000",
  background: "#f8f5ef", // screen background: warm, not pure white
  card: "#fff", // cards sit on the background

  // Gradients (top-left → bottom-right) for the hero cards and main buttons
  gradGreenFrom: "#23995a",
  gradGreenTo: "#0f5c35",
  gradPurpleFrom: "#9356d6",
  gradPurpleTo: "#5b2696",
};

// The type of a color set: "an object with exactly these keys".
// `typeof lightColors` makes TypeScript copy the shape, so the dark set
// below MUST have every key (a missing one is a red error).
export type Colors = typeof lightColors;

// Dark mode: dark GREY (not pure black, easier on the eyes), and the main
// colors a little brighter so they're readable on dark backgrounds.
export const darkColors: Colors = {
  green: "#2fa067",
  blue: "#478df2",
  red: "#e55b5b",
  darkRed: "#e2675a",
  purple: "#a86ce4",
  orange: "#f39243",
  yellow: "#f8c863",

  greenBg: "#1d3a2b",
  blueBg: "#1d2e45",
  redBg: "#432526",
  purpleBg: "#33284a",
  yellowBg: "#3d3320",
  greyBg: "#2c302e",

  text: "#f0f4f1",
  textSoft: "#c3ccc7",
  textMuted: "#9ea5a1",

  border: "#343a37",
  divider: "#363b39",
  dividerLight: "#2f3432",
  disabled: "#5a615d",
  white: "#fff",
  black: "#000",
  background: "#1b1e1d",
  card: "#262a28",

  gradGreenFrom: "#2fa067",
  gradGreenTo: "#145a37",
  gradPurpleFrom: "#a86ce4",
  gradPurpleTo: "#5e2f94",
};

// Rounded corners, the same everywhere
export const radius = {
  small: 8,
  medium: 12,
  large: 18,
};

// Space between things (padding, margins, gaps)
export const spacing = {
  small: 6,
  medium: 12,
  large: 16,
};

// A soft shadow for cards (Stitch design: very light, plus a 1px outline on
// the card itself). Android uses `elevation`, iPhone uses the shadow* values.
// Cards have NO border line: this soft shadow alone lifts them off the
// background. (Android draws `elevation`; iOS uses the shadow* values.)
// In dark mode the shadow hardly shows, but cards are a lighter grey than
// the background, so they still stand out.
export const cardShadow = {
  shadowColor: "#191c1b",
  shadowOpacity: 0.07,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 3 },
  elevation: 2,
};

// The app's fonts (Stitch design), loaded in src/app/_layout.tsx:
// Plus Jakarta Sans for titles, labels, buttons and money; Inter for normal text.
// With a custom font, the WEIGHT is a separate font file, so screens pick a
// fontFamily below instead of setting fontWeight.
export const fonts = {
  body: "Inter_400Regular", // normal text
  bodyMedium: "Inter_500Medium",
  bodySemibold: "Inter_600SemiBold", // product / customer names
  label: "PlusJakartaSans_600SemiBold", // buttons, chips, section titles
  title: "PlusJakartaSans_700Bold", // screen titles
  money: "PlusJakartaSans_700Bold", // peso amounts
};

// Text weights (Stitch design): regular for most text, semibold for labels
// and buttons, bold ONLY for screen titles and money.
export const weight = {
  regular: "400",
  semibold: "600",
  bold: "700",
} as const; // `as const` = these exact texts, which React Native's fontWeight accepts

// The smallest tap area for anything you can press (Design Brief: 48 px)
export const minTap = 48;

// Space at the end of a tab screen's list, so the round Scan button (it
// sticks out above the tab bar) never covers the last row
export const tabBarClearance = 64;

// ─── Text size setting ────────────────────────────────────────────────

export type TextSize = "normal" | "large" | "xlarge";

// How much bigger every font is, per setting. "Normal" = the sizes written
// in the screens (Mikkei, 2026-10-20: 1.1× looked too heavy; the older,
// smaller app looked cleaner). Large / Extra large are for reading glasses.
export const textScales: Record<TextSize, number> = {
  normal: 1,
  large: 1.15,
  xlarge: 1.3,
};

// Money as text with the peso sign and commas: 1234.5 → "₱1,234.50", -20 → "-₱20.00".
// Used everywhere money is shown, so all amounts look the same.
export function formatPeso(value: number): string {
  // Work with the number without its minus sign, and add the sign back at the end
  const fixed = Math.abs(value).toFixed(2); // "1234.50"
  // (-0.004 rounds to "0.00": that's zero, so no minus sign)
  const negative = value < 0 && fixed !== "0.00";
  const whole = fixed.slice(0, -3); // "1234" (everything except ".50")
  const cents = fixed.slice(-3); // ".50"

  // Put a comma before every group of 3 digits, counting from the right
  let withCommas = "";
  for (let i = 0; i < whole.length; i++) {
    const digitsLeft = whole.length - i; // how many digits from here to the end
    if (i > 0 && digitsLeft % 3 === 0) {
      withCommas = withCommas + ",";
    }
    withCommas = withCommas + whole[i];
  }

  return (negative ? "-₱" : "₱") + withCommas + cents;
}

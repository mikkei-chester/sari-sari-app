// All the app's colors and shared looks in ONE place. Screens use
// `colors.green` instead of writing "#2e7d32" themselves, so every screen
// matches, and changing a color here changes it everywhere.
// Style direction: see the pictures in /reference (soft background,
// white rounded cards, green + warm yellow).

export const colors = {
  // Main colors, each with a job
  green: "#1b7f4b", // selling, money coming in, the app's main color
  blue: "#1e6fd9", // normal actions (open, scan, restock, save)
  red: "#d93636", // low stock, short, remove
  darkRed: "#c0392b", // expenses (money going out)
  purple: "#7b3fb8", // utang
  orange: "#e8710a", // cash in the drawer, closing the day
  yellow: "#f6b93b", // warm accent (highlights, the Today card's numbers)

  // Light backgrounds for boxes and icon circles, matching the main colors
  greenBg: "#e6f4ec",
  blueBg: "#e7f0fc",
  redBg: "#fdecec",
  purpleBg: "#f2eafa",
  yellowBg: "#fff6e0",
  greyBg: "#f0f2f1",

  // Text
  text: "#1d2421", // normal text (almost black, a bit green)
  textSoft: "#4f5a55", // less important text
  textMuted: "#87918c", // small hints, labels

  // Lines, borders, the rest
  border: "#d5dbd8", // text box borders
  divider: "#e3e8e5", // lines between list rows
  dividerLight: "#eef1ef",
  disabled: "#b9c0bc", // grey buttons that can't be pressed
  white: "#fff",
  black: "#000",
  background: "#f5f7f6", // screen background: soft, not pure white
  card: "#fff", // cards sit on the background
};

// Rounded corners, the same everywhere
export const radius = {
  small: 8,
  medium: 12,
  large: 18,
};

// A soft shadow for cards. Android uses `elevation`, iPhone uses the shadow* values.
export const cardShadow = {
  shadowColor: "#000",
  shadowOpacity: 0.06,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 2,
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

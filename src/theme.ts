// All the app's colors in ONE place. Screens use `colors.green` instead of
// writing "#2e7d32" themselves, so every screen matches, and changing a
// color here changes it everywhere.

export const colors = {
  // Main colors, each with a job
  green: "#2e7d32", // selling, money coming in, "good"
  blue: "#1565c0", // normal actions (open, scan, restock, save)
  red: "#d32f2f", // low stock, short, remove
  darkRed: "#c62828", // expenses (money going out)
  purple: "#6a1b9a", // utang
  orange: "#e65100", // cash in the drawer, closing the day

  // Light backgrounds for boxes, matching the main colors
  greenBg: "#e8f5e9",
  blueBg: "#e3f2fd",
  purpleBg: "#f3e5f5",
  yellowBg: "#fff8e1",
  greyBg: "#f2f2f2",

  // Text
  text: "#222", // normal text
  textSoft: "#555", // less important text
  textMuted: "#777", // small hints, labels

  // Lines, borders, the rest
  border: "#999", // text box borders
  divider: "#ddd", // lines between list rows
  dividerLight: "#eee",
  disabled: "#aaa", // grey buttons that can't be pressed
  white: "#fff",
  black: "#000",
  background: "#fff", // screen background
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

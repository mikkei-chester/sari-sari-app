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

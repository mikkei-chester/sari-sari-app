// "Report a problem" and "Suggest a feature" (More → Help & fixes): opens
// Messenger to Sarry's Facebook page with a message already started. Nothing
// is sent until the person presses Send, and nothing about the store is in it.
// Only plain functions here, so they're easy to check (tests/report.test.mjs).

// The same Facebook page as on the website
const PAGE_ID = "61596296861885";
export const PAGE_LINK = `https://www.facebook.com/profile.php?id=${PAGE_ID}`;

export type ReportKind = "problem" | "idea";

export type PhoneInfo = {
  version: string; // Sarry's version, "1.11.0"
  build: string; // the build number, "16"
  system: string; // "Android 15" or "iOS 26.1"
  model: string; // "Infinix X6851"
};

// One line that says which Sarry and which phone
export function phoneLine(phone: PhoneInfo): string {
  return `Sarry ${phone.version} (${phone.build}) · ${phone.system} · ${phone.model}`;
}

export function reportMessage(kind: ReportKind, phone: PhoneInfo): string {
  const start = kind === "problem" ? "Problem in Sarry:" : "Idea for Sarry:";
  return `${start}\n\n\n${phoneLine(phone)}`;
}

// encodeURIComponent turns spaces, ? and & into codes, so the whole message
// arrives as one piece
export function messengerLink(message: string): string {
  return `https://m.me/${PAGE_ID}?text=${encodeURIComponent(message)}`;
}

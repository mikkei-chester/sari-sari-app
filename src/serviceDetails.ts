// What a store writes down for a GCash / Maya cash-in or cash-out: who it
// was, their number, the reference number and a note. All optional.
// Only plain functions here (no database, no screen), so they're easy to check.

// What was typed in the four boxes ("" = left empty)
export type ServiceDetails = {
  customerName: string;
  customerNumber: string;
  reference: string;
  note: string;
};

export const NO_DETAILS: ServiceDetails = { customerName: "", customerNumber: "", reference: "", note: "" };

// The same four as a saved record has them (null = left empty)
export type SavedDetails = {
  customerName: string | null;
  customerNumber: string | null;
  reference: string | null;
  note: string | null;
};

// Takes out spaces and dashes and uses capital letters, so "1234 567-890" and
// "1234567890" count as the same number. /[\s-]/g means "every space or dash".
export function compact(text: string): string {
  return text.replace(/[\s-]/g, "").toUpperCase();
}

// Does this record match what was typed in the history's search box?
export function matchesSearch(record: SavedDetails, searchText: string): boolean {
  const words = searchText.trim().toLowerCase();
  if (words === "") {
    return true;
  }
  // `?? ""` = use "" when the value is null
  if ((record.customerName ?? "").toLowerCase().includes(words)) {
    return true;
  }
  if ((record.note ?? "").toLowerCase().includes(words)) {
    return true;
  }
  // Numbers are compared without spaces and dashes
  const digits = compact(searchText);
  if (digits === "") {
    return false;
  }
  return compact(record.customerNumber ?? "").includes(digits) || compact(record.reference ?? "").includes(digits);
}

// The newest record that already has this reference number, or null.
// `<T extends SavedDetails>` = any kind of record that has those four fields,
// and the answer is the same kind.
export function findSameReference<T extends SavedDetails>(records: T[], reference: string): T | null {
  const wanted = compact(reference);
  if (wanted === "") {
    return null;
  }
  const found = records.find((record) => compact(record.reference ?? "") === wanted);
  return found ?? null;
}

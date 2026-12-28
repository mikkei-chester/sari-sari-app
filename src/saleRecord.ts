import i18n from "@/i18n";
import { formatPeso } from "@/theme";

// The text sent when the owner taps Share on a sale (Messenger, SMS...).
// Used by the sale sheet after Done (ReceiptModal) and by More → Sales records,
// so both send exactly the same thing.
//
// It's a "sales record", NOT an official receipt: Sarry isn't a BIR-registered
// POS, so the last line says so. Why: vault/06 Reference/Sarry Going Public Plan 2026-11-17.md

export type SaleRecordLine = {
  count: number; // how many pieces
  name: string;
  price: number; // the price of ONE piece
};

export type SaleRecord = {
  time: string; // e.g. "Oct 22, 2026, 2:05 PM"
  lines: SaleRecordLine[];
  total: number;
  paidBy: string; // "Cash", "GCash", or "On Ana's utang"
  cashGiven: number | null; // null = the cash given wasn't typed
  number: string; // "R-000012" from receiptNumber()
};

export function saleRecordText(record: SaleRecord): string {
  const t = i18n.t.bind(i18n);

  // One line per item: "2 × Coke Mismo  ₱40.00"
  const itemLines = record.lines.map((line) => `${line.count} × ${line.name}  ${formatPeso(line.count * line.price)}`);

  // Cash and change lines, only when the cash given was typed and covers the total
  let cashLines = "";
  if (record.cashGiven !== null && record.cashGiven >= record.total) {
    const change = Math.round((record.cashGiven - record.total) * 100) / 100;
    cashLines =
      `${t("receipt.shareCash")}: ${formatPeso(record.cashGiven)}\n` +
      `${t("receipt.shareChange")}: ${formatPeso(change)}\n`;
  }

  // "\n" = a new line, "\n\n" = an empty line between parts
  return (
    `${t("receipt.shareTitle")}\n${record.time}\n\n` +
    `${itemLines.join("\n")}\n\n` +
    `${t("receipt.total")}: ${formatPeso(record.total)}\n` +
    `${t("receipt.paidBy")}: ${record.paidBy}\n` +
    cashLines +
    `${t("receipt.recordNo", { number: record.number })}\n\n` +
    `Salamat po!\n` +
    t("disclaimer.saleRecord")
  );
}

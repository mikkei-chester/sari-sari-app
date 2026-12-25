import i18n from "@/i18n";
import type { SlipContent } from "@/slipLayout";
import { formatPeso } from "@/theme";

// What is sent when the owner taps Share on a sale (Messenger, SMS...): as
// text (saleRecordText) or as a picture of a paper slip (saleSlipContent).
// Both are here so they always say the same thing. Used by the sale sheet
// after Done (ReceiptModal) and by More → Sales records.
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
  utang?: boolean; // true = put on utang (the slip's stamp says UTANG). `?` = may be left out
};

// "2 × Coke Mismo"
function itemName(line: SaleRecordLine): string {
  return `${line.count} × ${line.name}`;
}

// Cash and change, only when the cash given was typed and covers the total.
// null = show neither.
function cashAndChange(record: SaleRecord): { cash: string; change: string } | null {
  if (record.cashGiven === null || record.cashGiven < record.total) {
    return null;
  }
  const change = Math.round((record.cashGiven - record.total) * 100) / 100;
  return { cash: formatPeso(record.cashGiven), change: formatPeso(change) };
}

export function saleRecordText(record: SaleRecord): string {
  const t = i18n.t.bind(i18n);

  // One line per item: "2 × Coke Mismo  ₱40.00"
  const itemLines = record.lines.map((line) => `${itemName(line)}  ${formatPeso(line.count * line.price)}`);

  const money = cashAndChange(record);
  let cashLines = "";
  if (money !== null) {
    cashLines = `${t("receipt.shareCash")}: ${money.cash}\n` + `${t("receipt.shareChange")}: ${money.change}\n`;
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

// The same record as words for the picture. src/slipLayout.ts decides where
// each one goes. storeName = the name from Settings (null or "" = not set).
export function saleSlipContent(record: SaleRecord, storeName: string | null): SlipContent {
  const t = i18n.t.bind(i18n);

  const payments = [{ label: t("receipt.paidBy"), value: record.paidBy }];
  const money = cashAndChange(record);
  if (money !== null) {
    payments.push({ label: t("receipt.shareCash"), value: money.cash });
    payments.push({ label: t("receipt.shareChange"), value: money.change });
  }

  return {
    storeName: storeName !== null && storeName.trim() !== "" ? storeName.trim() : "Sarry",
    title: t("receipt.shareTitle"),
    time: record.time,
    items: record.lines.map((line) => ({ name: itemName(line), amount: formatPeso(line.count * line.price) })),
    totalLabel: t("receipt.total"),
    total: formatPeso(record.total),
    payments: payments,
    // Store words, the same in every language
    stamp: record.utang === true ? "UTANG" : "BAYAD",
    utang: record.utang === true,
    thanks: "Salamat po!",
    number: t("receipt.recordNo", { number: record.number }),
    disclaimer: t("disclaimer.saleRecord"),
  };
}

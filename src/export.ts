// Export: save products or sales as a CSV file (opens in Google Sheets / Excel)
// and open the phone's share menu, like the backup does.
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { SQLiteDatabase } from "expo-sqlite";

import {
  getClosingHistory,
  getDailySummary,
  getProductsForExport,
  getSalesForExport,
} from "@/db";

// CSV = "comma-separated values": one line per row, commas between the cells.
// A cell that has a comma, a quote or a new line in it must be put in "quotes",
// and any " inside it is written twice (""). Example: Coke, 1.5L → "Coke, 1.5L"
function csvCell(value: string | number): string {
  const text = String(value);
  const needsQuotes = text.includes(",") || text.includes('"') || text.includes("\n");
  if (!needsQuotes) {
    return text;
  }
  // .replaceAll('"', '""') = write every " twice
  return '"' + text.replaceAll('"', '""') + '"';
}

// Turn rows (lists of cells) into the CSV text
function toCsv(rows: (string | number)[][]): string {
  const lines = rows.map((row) => {
    return row.map(csvCell).join(",");
  });
  return lines.join("\n");
}

// Round money to centavos, so 3 × 9.1 doesn't show as 27.299999999999997
function money(value: number): number {
  return Math.round(value * 100) / 100;
}

// Today's date as text, e.g. "2026-10-18"
function todayText(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

// Write the text into a file in the cache folder and open the share menu
async function shareCsv(fileName: string, csvText: string) {
  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error("Sharing isn't available on this phone.");
  }

  const file = new File(Paths.cache, fileName);
  if (file.exists) {
    file.delete();
  }
  file.create();
  // "\uFEFF" is an invisible marker (a "BOM") at the very start of the file.
  // It tells Excel the file is UTF-8, so letters like ñ, é or Chinese
  // characters show correctly instead of garbled. Google Sheets ignores it.
  file.write("\uFEFF" + csvText);

  await Sharing.shareAsync(file.uri, {
    dialogTitle: "Open in a spreadsheet",
    mimeType: "text/csv",
  });
}

export async function exportProductsCsv(db: SQLiteDatabase) {
  const list = await getProductsForExport(db);

  // The first row is the column titles
  const rows: (string | number)[][] = [
    [
      "Name",
      "Price",
      "Stock",
      "Stock value",
      "Low-stock alert",
      "Barcode",
      "Tracks stock",
      "Status",
    ],
  ];

  // Add up the value of everything on the shelf (products in use only)
  let totalPieces = 0;
  let totalValue = 0;

  for (const item of list) {
    const product = item.product;
    // Stock value = price × stock (only for products that count their stock)
    const value = product.trackStock ? money(product.price * product.stock) : 0;

    if (!item.archived && product.trackStock) {
      totalPieces = totalPieces + product.stock;
      totalValue = totalValue + value;
    }

    rows.push([
      product.name,
      product.price,
      product.trackStock ? product.stock : "",
      product.trackStock ? value : "",
      product.trackStock ? product.lowStockLevel : "",
      product.barcode !== null ? product.barcode : "",
      product.trackStock ? "yes" : "no (loose)",
      item.archived ? "removed" : "in use",
    ]);
  }

  // A total row at the bottom
  rows.push([]);
  rows.push(["TOTAL (in use)", "", totalPieces, money(totalValue), "", "", "", ""]);

  await shareCsv(`sari-sari-products-${todayText()}.csv`, toCsv(rows));
}

export async function exportSalesCsv(db: SQLiteDatabase) {
  const sales = await getSalesForExport(db);

  const rows: (string | number)[][] = [
    ["Date", "Time", "Product", "Quantity", "Price each", "Total"],
  ];
  for (const sale of sales) {
    rows.push([
      // soldAt looks like "2026-10-18 14:05:00":
      // characters 0–9 are the date, 11–15 the time (hours:minutes)
      sale.soldAt.slice(0, 10),
      sale.soldAt.slice(11, 16),
      sale.productName,
      sale.quantity,
      sale.priceEach,
      money(sale.quantity * sale.priceEach),
    ]);
  }

  await shareCsv(`sari-sari-sales-${todayText()}.csv`, toCsv(rows));
}

export async function exportDailySummaryCsv(db: SQLiteDatabase) {
  const days = await getDailySummary(db);
  const closings = await getClosingHistory(db);

  const rows: (string | number)[][] = [
    [
      "Date",
      "Sales (₱)",
      "Items",
      "Number of sales",
      "Put on utang (₱)",
      "Utang paid (₱)",
      "Expenses (₱)",
      "GCash & load cash (₱)",
      "GCash & load fees (₱)",
      "Cash expected (₱)",
      "Drawer counted (₱)",
      "Short (−) / over (₱)",
    ],
  ];
  for (const day of days) {
    // The closing of this day, if the day was closed.
    // countedAt starts with the date ("2026-10-18 20:05:00").
    const closing = closings.find((c) => c.countedAt.slice(0, 10) === day.day);

    rows.push([
      day.day,
      money(day.pesos),
      day.items,
      day.sales,
      money(day.putOnUtang),
      money(day.utangPaid),
      money(day.expenses),
      money(day.serviceDrawer),
      money(day.serviceFees),
      // Same formula as the Today screen: sales − on utang − paid by GCash/Maya
      // + utang paid in cash − expenses paid from the drawer
      // + GCash / load services (cash-out takes cash out)
      money(
        day.pesos -
          day.putOnUtang -
          day.digitalSales +
          (day.utangPaid - day.digitalPaid) -
          day.expensesFromDrawer +
          day.serviceDrawer
      ),
      // Empty cells when the day wasn't closed
      closing !== undefined ? money(closing.counted - closing.startingChange) : "",
      closing !== undefined ? closing.difference : "",
    ]);
  }

  await shareCsv(`sari-sari-daily-${todayText()}.csv`, toCsv(rows));
}

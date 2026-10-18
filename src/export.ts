// Export: save products or sales as a CSV file (opens in Google Sheets / Excel)
// and open the phone's share menu, like the backup does.
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { SQLiteDatabase } from "expo-sqlite";

import { getAllProducts, getSalesForExport } from "@/db";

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
  file.write(csvText);

  await Sharing.shareAsync(file.uri, {
    dialogTitle: "Open in a spreadsheet",
    mimeType: "text/csv",
  });
}

export async function exportProductsCsv(db: SQLiteDatabase) {
  const products = await getAllProducts(db);

  // The first row is the column titles
  const rows: (string | number)[][] = [
    ["Name", "Price", "Stock", "Low-stock alert", "Barcode", "Tracks stock"],
  ];
  for (const product of products) {
    rows.push([
      product.name,
      product.price,
      product.trackStock ? product.stock : "",
      product.trackStock ? product.lowStockLevel : "",
      product.barcode !== null ? product.barcode : "",
      product.trackStock ? "yes" : "no (loose)",
    ]);
  }

  await shareCsv(`sari-sari-products-${todayText()}.csv`, toCsv(rows));
}

export async function exportSalesCsv(db: SQLiteDatabase) {
  const sales = await getSalesForExport(db);

  const rows: (string | number)[][] = [["Date and time", "Product", "Quantity", "Price each", "Total"]];
  for (const sale of sales) {
    rows.push([
      sale.soldAt,
      sale.productName,
      sale.quantity,
      sale.priceEach,
      // Round to centavos so 3 × 9.1 doesn't show as 27.299999999999997
      Math.round(sale.quantity * sale.priceEach * 100) / 100,
    ]);
  }

  await shareCsv(`sari-sari-sales-${todayText()}.csv`, toCsv(rows));
}

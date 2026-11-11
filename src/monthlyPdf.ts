// The Monthly report as a one-page PDF (Share the month).
// expo-print turns HTML into a PDF, the same way the barcode labels work.
// No words here: the screen passes the text it already shows (from en.ts),
// so this file only lays it out.

import { escapeHtml } from "@/labels";

// One block of the page: a heading and its rows ("Sales" ... "₱18,450.00")
export type PdfSection = {
  heading: string;
  rows: { label: string; value: string }[];
};

export type MonthlyPdf = {
  storeName: string; // "Aling Nena's Store", or "Sarry" when none is set
  title: string; // "October 2026"
  subtitle: string; // "The whole month (31 days)"
  bigLabel: string; // "Net tubo"
  bigValue: string; // "₱4,820.00"
  bigNote: string; // "₱1,240.00 more than September" (may be empty)
  sections: PdfSection[];
  footer: string; // "Made with Sarry on Nov 12, 2026"
};

// One section as an HTML table: the label on the left, the amount on the right
function sectionHtml(section: PdfSection): string {
  let rows = "";
  for (const row of section.rows) {
    rows += `<tr><td>${escapeHtml(row.label)}</td><td class="num">${escapeHtml(row.value)}</td></tr>`;
  }
  return `<h2>${escapeHtml(section.heading)}</h2><table>${rows}</table>`;
}

// The whole page. Plain colors and system fonts: it has to print well in
// black and white too.
export function monthlyPdfHtml(pdf: MonthlyPdf): string {
  let sections = "";
  for (const section of pdf.sections) {
    // Skip empty sections (no expenses this month = no heading with nothing under it)
    if (section.rows.length > 0) {
      sections += sectionHtml(section);
    }
  }
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@page { size: A4; margin: 14mm; }
body { font-family: sans-serif; color: #191c1b; font-size: 11pt; }
.store { color: #5e6360; font-size: 10pt; }
h1 { font-size: 20pt; margin: 2mm 0 0; }
.sub { color: #5e6360; margin-bottom: 5mm; }
.big { border: 1.5pt solid #1b7f4b; border-radius: 4mm; padding: 4mm; margin-bottom: 4mm; }
.bigLabel { color: #1b7f4b; font-size: 10pt; text-transform: uppercase; letter-spacing: 0.5pt; }
.bigValue { font-size: 24pt; font-weight: bold; }
.columns { column-count: 2; column-gap: 8mm; }
h2 { font-size: 12pt; margin: 4mm 0 1mm; break-after: avoid; }
table { width: 100%; border-collapse: collapse; break-inside: avoid; }
td { padding: 1mm 0; border-bottom: 0.5pt solid #e8e5dd; }
.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; padding-left: 3mm; }
.footer { color: #7d8380; font-size: 9pt; margin-top: 6mm; }
</style></head><body>
<div class="store">${escapeHtml(pdf.storeName)}</div>
<h1>${escapeHtml(pdf.title)}</h1>
<div class="sub">${escapeHtml(pdf.subtitle)}</div>
<div class="big">
  <div class="bigLabel">${escapeHtml(pdf.bigLabel)}</div>
  <div class="bigValue">${escapeHtml(pdf.bigValue)}</div>
  <div>${escapeHtml(pdf.bigNote)}</div>
</div>
<div class="columns">${sections}</div>
<div class="footer">${escapeHtml(pdf.footer)}</div>
</body></html>`;
}

---
date: 2026-11-01
---
# No pie chart: bars and a split bar

## Question
Mikkei asked to simplify the graphs on Insights and the Report, and what Claude thinks of adding a pie chart.

## Options
1. Pie or donut for How customers paid and Sales by category.
2. Keep the split bar and ranked bars, and make them easier to read.

## Decision
Option 2 for now; Mikkei can still ask for a donut on How customers paid. It needs no new library (`react-native-svg` is installed).

- **Split bar** (How customers paid): thicker, only the ways really used, biggest first.
- **Ranked bars** (Sales by category): with a % added, so the share a pie would show is a number.
- **Bar charts:** one plain sentence first ("Thu is your best day"), numbers only on the bar that matters, tap a bar for its own, stronger bars. Busy hours uses the same 2-hour blocks on both screens (`src/busyHours.ts`).

## Why
People judge the lengths of bars more exactly than the angles of slices, especially close values like Sarry's categories (₱285, ₱270, ₱228). A pie also takes more room on a phone and needs more colors. Its strength, seeing shares of a whole, is covered by the split bar and the %.

Checked with the dataviz palette validator on 2026-11-01: blue (GCash) and purple (Maya) FAIL color-blind separation (ΔE 5.8 light, 3.2 dark), and in dark mode they are also below the normal-vision floor (13.9), with orange slightly outside the lightness band. So color can't carry it alone: the split bar has 2 px gaps, and its list has names, % and amounts in the same order as the bar. Colors unchanged: they match Transactions. Recoloring is still open.

---
status: doing
version: 1.9
---
# Monthly report

**Spec agreed 2026-10-27** (answers below). **All 6 steps built 2026-11-12 (branch `feature/1.9`), NOT tested on the phone yet.** Layout A picked (like the Report): [[Monthly report - like the Report, same days compared]].

## The end goal
At the end of a month (or any day during it), the owner can answer in **under 30 seconds**:
1. **Did the store make money this month?** (net tubo after expenses)
2. **Better or worse than last month?** (and by how much)
3. **Where did it come from, and where did it go?** (best products, expenses, utang)

It's the "big picture" screen for Mikkei and the parents, the one you'd look at on the 1st of the month, or show the family. The Report tab stays the **daily** screen (today's drawer, Close the day).

## Why the 30-day chip isn't enough
"Last 30 days" is a rolling window (Sept 28 – Oct 27). It never matches a real month, so you can't say "October was better than September". Stores, suppliers and BIR think in **calendar months**.

## What it shows (top to bottom)
Screen `/monthly` (More → Monthly report, and a "See the month ›" link on the Report tab).

1. **Month switcher:** `‹ October 2026 ›`. The arrows go one month back / forward; no going past this month. The current month says "October so far (27 days)".
2. **The big number: Net tubo** = tubo from sales − store expenses, with **▲ ₱1,240 vs September** (green up / red down), and **"Sales ₱18,450"** in one line right under it, so both are seen at once. A month with no sales yet: Sarry + "Nothing sold this month yet".
3. **4 tiles:** Sales (₱) · Tubo · Expenses · Pieces sold.
4. **Day by day:** a bar chart, one bar per day of the month (the existing `BarChart`). Below: best day ("Best day: Sat Oct 12, ₱2,430"), average per day open, days with no sales.
5. **How people paid:** Cash / GCash / Maya / Put on utang (amounts + a thin split bar).
6. **Utang this month:** given (put on utang) vs collected (payments), and "still owed at the end of the month".
7. **Top 5 best sellers** (pieces) and **top 5 tubo makers** (pesos): the same queries Insights uses, but for the month.
8. **Expenses:** the total per description, biggest first (ice, kuryente, jeep fare...).
8b. **Stock on the shelf:** one line, "₱6,200 of stock on your shelves (at puhunan)" = stock × cost of every counted product that has a puhunan. Tells how much money is sitting on the shelves. (Today's value, so only for the current month.)
9. **Warning line (when needed):** "₱3,200 of sales had no puhunan, so the tubo is lower than shown." (the same as the Report's no-puhunan warning)
10. **Share the month:** a one-page PDF summary (expo-print, already installed for labels) to share on Messenger or keep as a record. Last step.

## What it does NOT do
- No editing: it only reads. Changes happen on the Transactions / Expenses screens.
- No new tables or migrations: everything comes from `sales`, `expenses`, `utang_entries`, `utang_payments`.
- No server, no internet ([[Local SQLite, no server]]).
- Not shown in Counter Mode (owner money, like the Report).

## How it works (for the code)
- Today the SQL counts "the last N days back from today" (`periodStart(days)` in `src/db.ts`). The month needs a **date range** instead: `date(sold_at, 'localtime') BETWEEN '2026-10-01' AND '2026-10-31'`, still in local (Philippine) time, like now.
- New in `src/db.ts`: `getMonthTotals(db, month)` (the same numbers as `SalesTotals`, for a range), `getMonthDays(db, month)` (one row per day), and month versions of top sellers / top tubo / expenses by description. `month` = text like `"2026-10"`.
- Last month for the ▲▼ = the same function with the month before.
- New concepts: SQLite `strftime('%Y-%m', ...)` and date ranges; JS `Date` for "the month before" / "how many days in this month".

## Steps (each one is testable on the phone)
1. [x] `/monthly` with the switcher + net tubo + ▲▼ vs last month + 4 tiles
2. [x] Day-by-day chart + best day / average
3. [x] How people paid + utang this month
4. [x] Top 5 sellers, top 5 tubo, expenses by description, no-puhunan warning
5. [x] Links: More → Monthly report, Report tab → "See the month ›"
6. [x] Stock on the shelf line + share the month as a PDF

## Built differently from the spec (2026-11-12)
- The current month is compared with the **same days** of the month before (Oct 1–12 vs Sep 1–12), not the whole month: a half month always looked worse.
- The no-puhunan line says those sales are "not in the tubo" (the spec said "lower than shown", which was backwards: the real tubo is higher).
- `BarChart` got a `many` mode for 31 bars: thin gaps, a label every 7 days, one line above the chart names the tapped day.
- Expenses with the same description in different case ("Ice" / "ice ") are added together.

## Done when
- [ ] I can pick September and October and see which month made more net tubo
- [ ] The October numbers match adding up October's days in the Report / Transactions
- [ ] A month with no sales shows Sarry, not zeros everywhere
- [ ] Works in dark mode and big text; hidden in Counter Mode

## Answers (2026-10-27)
- **Big number:** Mikkei isn't sure yet (not much real use). So: net tubo big, sales in the line right under it. Revisit after a month of real use.
- **Restock spending as an expense: no.** It would count the same money twice: tubo already takes off the puhunan of every piece *sold*. Buying stock isn't a loss, the money just becomes stock on the shelf. Instead, the one-line **Stock on the shelf** (8b): no new data or field, no clutter. See [[No restock spending in the monthly report]].
- **PDF: yes**, it's useful (send to family, keep a record of each month), and expo-print is already installed. Last step.

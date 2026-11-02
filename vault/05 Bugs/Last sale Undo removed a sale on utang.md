---
date: 2026-11-02
status: fixed
---
# Last sale Undo removed a sale on utang

## Error message
No error shows. Found by reading the code in [[Sarry Audit 2026-11-02]] (risk 1).

## Cause
Home's Last sale bar shows the newest sale of the last 5 minutes from anywhere, including a basket just put on someone's utang. Undo (`undoSale`) deleted the sale and put the stock back without looking at the receipt, so the customer still owed for it. The 2026-10-31 fix ([[Utang sale changed outside its receipt]]) covered Transactions and swipe, not this bar.

## Fix
- `getRecentSale` gives `onUtang`; the bar shows the Transactions message with Open Receipts instead.
- `undoSale` itself refuses a sale whose receipt has a customer, so no screen can do it again. Commit 975ef27.

⚠ Not tested on the phone yet. Test: put a basket on utang → Home → Undo.

## Lesson
Guard the shared function, not only the screens: the next new screen gets the guard for free.

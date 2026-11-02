---
date: 2026-11-02
status: fixed
---
# An unfinished basket became cash sales after the app was killed

## Error message
No error. Found in [[Sarry Audit 2026-11-02]] (risk 4).

## Cause
Scan to sell and Counter Mode save each sale on scan; the receipt (cash or utang) is saved on Done / Put on utang. If the app was killed in between (crash, battery, phone call), the items stayed as cash sales without a receipt. `usePreventRemove` only covers leaving the screen, not the app dying.

## Fix
`src/openBasket.ts`: the custom hook `useOpenBasket` keeps the list's sale ids in `settings` (`open_basket_sell` / `open_basket_counter`) every time the list changes. On opening, sales that still have no receipt (`getUnfinishedSales`) come back on the list with a message: finish them with Done / Put on utang / Undo. Commit 70b1c70.

⚠ Not tested on the phone yet. Test: scan 2 items, swipe the app away, open Scan to sell again.

## Lesson
Anything that's "half done" in memory needs a note on disk, or a crash finishes it the wrong way.

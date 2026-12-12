---
date: 2026-12-12
---
# Last sale bar - a strip on the tab bar

## Question
Gemini's live QA (2026-12-12): after a 1-tap sale, the floating "Last sale" pill (34 above the tab bar) covered the second row of Home tiles (Low stock, Expenses, All tools), and taps landed on Expenses when it went away.

## Options
- A: a slim full-width strip flush on the tab bar, with a gap in the middle for the raised Scan button.
- B: at the top, like the other toasts (far from the thumb, covers Close the day in the evening).
- C: keep it floating and ignore taps on the tiles for 300 ms after it closes.
- (Not an option: back in the list. That pushed every card down about 44 right after a sale, so the next tap hit the wrong product.)

## Decision
A, picked by Mikkei. Left: "1 × Coke" + Sukli. Middle: a gap for the Scan button. Right: Undo + ×, which stay in place when the left side empties after 8 s. The full "Last sale: ..." stays as the screen reader label.

## Why
It sits where nothing tappable was (the band beside the Scan button), so it covers about 44 above the tab bar instead of the 34–78 band. Nothing moves when it shows up, so the 1-tap rule still holds. Trade-off: the product name has little room on a 360-wide phone, more so at Extra large.

## Update 2026-12-12: one sale message, not two (option B)
The top "Sold 1 × …" message showed the same sale as the strip and covered the header. Sales on Home now show only the strip; the running total ("Total ₱168.00") moved from the top message into the strip. The top message is kept for sold out + RESTOCK, "Undone …" and photo saved. Undo always asks first now (the top message's UNDO didn't). Option A (push Home's tiles up while the strip shows) was not picked: the screen would jump on every sale.

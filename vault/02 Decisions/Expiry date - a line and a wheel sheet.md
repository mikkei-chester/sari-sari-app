---
date: 2026-11-12
status: decided
---
# Expiry date: a line and a wheel sheet

## The question
Mikkei asked for a scroll wheel for the date, and pointed out that in Add Item the date row appeared BELOW the stock box, under the keyboard, so it could be missed while typing the stock.

## Options I considered
- **A:** Keep the chooser inside the form, swap the − / + day row for a Day | Month | Year wheel, scroll the page down when the keyboard closes. No extra tap, but taller, and still depends on the scroll.
- **B:** A short line "Expires  No date ›" (calendar cartoon) right after the stock; tap → keyboard closes, a sheet with the quick chips + the wheel, No date / Set date.

## Decision
B (Mikkei picked it). Same line on the product screen's restock (under the product) and in Add Item step 3 (typing the stock scrolls the page to the end so the line shows above the keyboard). The wheel is our own `DateWheel` (snapping ScrollViews), no library.

## Why
One line fits where the eye already is and stays visible above the keyboard. Most products have no date, so it costs zero taps for them; a date costs one tap more than before, but the wheel reaches a date months away much faster than holding +.

## When I'd revisit this
If the wheel is fiddly with one hand at the counter, or if most products DO get a date (then show the chips inline again).

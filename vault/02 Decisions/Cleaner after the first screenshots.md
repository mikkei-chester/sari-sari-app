---
date: 2026-10-20
status: decided
---
# Cleaner after the first screenshots

## Question
Mikkei's first v9 screenshots looked heavy and crowded ("the older app is much cleaner"), and the scan / QR button on Home had moved down. What do we fix right away, before the bigger look redesign?

## Decision (fixes that bring back what Mikkei already liked)
- **Text size:** Normal = 1× again (was 1.1×). Large 1.15×, Extra large 1.3×.
- **Home:** the search bar with the round scan button is back at the **top**, like the older app and `reference/` pictures 3 and 5.
- **Product rows:** a small round "+" for restock instead of a "+ Stock" text button. A missing photo shows the first letter.
- **Utang list:** "since Oct 18 · 2 days" on one line.
- **Counter Mode:** front/back camera switch, **Again +1** (sell the same item again without rescanning), tap the paused camera to scan right away.

## Brief change
"Every icon has a text label" now has an exception: a few universal row actions (the "+" restock, the × clear and the scan circle in the search bar) may be icon-only, but they always have a screen reader label. Everywhere else, the label rule stays.

## Why
The labels and the 1.1× text made every row two lines tall, which was worse to read than the old compact rows. The references keep row actions small and give the space to the name and price.

Links: [[Design Brief]] · [[Design References]] · [[Design ownership and process]]

---
date: 2026-12-18
status: fixed
---
# Report green card covered by the next card

## Error message
No error. On the Report tab (Sarry Dev, Infinix), "How customers paid" sat on top of the bottom of the green Net tubo card.

## Cause
The green card slid in with `FadeInDown` (stackIn). It stopped partway, so it stayed about 25 points too low, under the next card. Same family as [[Monthly cards stuck faded]].

## Fix
No slide-in on the three Report cards (plain `View`s, in `today.tsx`). Also swapped the faint wallet mark on Net tubo for the cartoon money icon on a white disc. Checked on Sarry Dev.

## Lesson
Third bug from a cut-off entering animation. Cards with a shadow: no slide-in.

## Also on Utang and More (2026-12-19)
Same bug (B4 in [[Sarry Audit 2026-12-19]]): the top card sometimes stuck too low. `customers.tsx` (the header) and `more.tsx` (all blocks) now use plain `View`s. Both looked right on Sarry Dev (it only happened sometimes, so keep an eye on it). `stackIn` is still used on Insights, Expenses, Sales records, Transactions, Closings, Low stock and Shopping trips.

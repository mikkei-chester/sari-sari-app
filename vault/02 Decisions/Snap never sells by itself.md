---
date: 2026-12-28
---
# Snap never sells by itself

**Question:** Keep "Sell items Snap knows without asking"?
**Decision:** No. Snap always shows its best 3 and waits for a tap. The switch is gone, and an old "on" saved on a phone is ignored (`src/snapSelling.ts`).
**Why:** A wrong guess takes the wrong item off the stock, and other owners won't notice. A barcode still sells at once, because it isn't a guess.
**To bring it back:** one line in `src/snapSelling.ts`, plus the switch.
See [[Version 1.11]].

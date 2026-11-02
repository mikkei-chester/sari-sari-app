---
date: 2026-11-02
status: fixed
---
# Choose products could leave cash sales without the utang

## Error message
No error. Found in [[Sarry Audit 2026-11-02]] (risk 7).

## Cause
Customer screen → Add utang → Choose products sold each item, then saved the receipt, then the utang line, each on its own. If a later step failed, the items stayed as cash sales nobody paid for. No double-tap guard in that function.

## Fix
`handlePicked` (customer/[id].tsx): if the receipt or utang fails, the sales are taken back (`voidReceipt` when the receipt was saved, else `undoSale` per sale). `savingRef` guards double taps. Commit b0e9622.

⚠ Not tested on the phone yet (the failure itself is hard to cause on purpose).

## Lesson
One real event saved in several steps needs a way back when a later step fails.

---
date: 2026-11-02
status: fixed
---
# Voided utang after a bayad showed a minus balance

## Error message
No error. Found in [[Sarry Audit 2026-11-02]] (risk 6).

## Cause
Payments aren't tied to one utang: they pay the oldest first. Voiding a ₱100 utang receipt when Ana had paid ₱50 left her at −₱50: right in numbers (the store owes her ₱50), but nothing warned, and the card said "All paid −₱50".

## Fix
- Void (Receipts) and delete utang (customer screen) add a line when the balance would go below 0: "{{name}} already paid toward it… {{amount}} more than they owe".
- Below 0 shows as credit: the card says "Credit: they paid extra" with the amount (no minus) and "It comes off their next utang. Or give it back in cash."; the Utang list pill says "credit ₱50".
- `getCustomerBalance(db, id)` and `Receipt.customerId` (db.ts). Commit ae02558.

⚠ Not tested on the phone yet.

## Lesson
A number that's right can still read wrong: say what it means.

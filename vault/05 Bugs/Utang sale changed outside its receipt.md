---
date: 2026-10-31
status: fixed
---
# Utang sale changed outside its receipt

## Error message
No error shows. Found by reading the code in [[UX audit 2026-10-31]]. Cash expected and a customer's balance could quietly go wrong.

## Cause
A sale put on utang is two records: the sale, and the utang line. Receipts changed both together, but other screens changed only one:
- Transactions → Void: sale gone, customer still owes, Cash expected too low.
- Transactions → Change payment to GCash: subtracted as utang and as GCash, Cash expected too low.
- Customer screen → delete the utang line: sale stays, Cash expected too high, drawer looks short.

Choose products on the customer screen also saved no receipt, so nothing linked the two.

## Fix
- Transactions shows a utang sale's message and an Open Receipts button instead of Void / Change payment.
- Deleting a utang line that has a receipt voids the receipt (`voidReceipt`), after saying so.
- Choose products saves a receipt marked with the customer and links the utang line to it.
- Older lines from Choose products have no receipt: the delete popup warns to void the sale in Transactions too.

The first fix missed swiping left on a sale, found from the screenshot's "Swipe left to void" hint. Swipe now shows the same message.

⚠ Not tested on the phone yet.

## Lesson
When one real event is saved as two records, only one function should change them, and every screen should go through it.

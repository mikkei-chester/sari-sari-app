---
date: 2026-10-21
status: fixed
---
# Voided utang receipt kept the utang

## Error message
No error. Found in review: Receipts → open a receipt that was **Put on utang** → Void. The sales and stock went back, but the customer **still owed** the amount, and the report's "put on utang" was still subtracted from Cash in the drawer for a sale that no longer existed.

## Cause
`voidReceipt` deleted the receipt's sales but not the utang entry: the utang entry had no link to its receipt.

## Fix
Migration: `utang_entries.receipt_id`. Scan to sell → Put on utang now saves the receipt FIRST and then `addUtangEntry(…, receiptId)`. `voidReceipt` also runs `DELETE FROM utang_entries WHERE receipt_id = ?`.
Receipts put on utang BEFORE this fix have no link: voiding one of those still leaves the utang line → delete it by hand on the customer's screen (tap the line).

## Lesson
When one action writes rows in two tables, keep a link between them, so undoing it can find both.

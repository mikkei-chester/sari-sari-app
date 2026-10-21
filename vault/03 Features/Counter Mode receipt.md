---
status: done
version: 1.3
---
# Counter Mode receipt

From [[Feedback 2026-10-21]] item 2. Counter Mode → **Next customer** (also from the Sukli sheet) now saves the basket AND shows a receipt: ✓ pop, items (same name added up), total, Paid by (tap to change, saved), change calculator for cash / my QR for GCash-Maya, Ref., "Saved in More → Receipts", **Share** and **Next customer** (clears the counter).

- New shared component `src/components/ReceiptModal.tsx` (props: visible, receiptId, time, lines, total, startMethod, doneLabel, note?, onDone). Scan to sell uses it too (its old receipt code + styles moved there, `sell.tsx` 100+ lines shorter).
- Counter Mode can't open other screens (locked to the counter on purpose), so the receipt SAYS where receipts are instead of linking.

## Done when
- [x] Built, released in 1.3.0 (Scan to sell receipt looks the same as before)
- [ ] Phone: Counter Mode → scan 2 → Next customer → receipt → change Paid by → Share → Next customer; Scan to sell → Done still shows its receipt

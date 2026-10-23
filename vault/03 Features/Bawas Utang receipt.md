---
status: done
version: 1.4
---
# Bawas Utang receipt

Idea #13 from [[Future features]], picked for 1.4.
- After **Bayad** on a customer's screen: a sheet with ✓, name, time, **Before**, **Paid · method · ref**, **Still owes** (or "Fully paid! 🎉"), a bar "% of the utang paid", **Share** and **Done**. (Replaces the old "Fully paid" popup.)
- Tap a **payment** in the history → the same receipt for that payment (worked out by walking the history oldest-first with a running balance). It has **Delete this payment** (PIN + confirm), so the old "tap to delete" still works for payments. Tapping an **utang** line still deletes it.
- Share: SMS straight to the customer's number if saved, else the share menu.
- Code: `src/components/BayadReceipt.tsx` (Sheet), `bayadInfoFor` / `shareBayad` in `src/app/customer/[id].tsx`. No database change.

## Done when
- [x] Built, released in 1.4.0
- [ ] Phone: Bayad ₱200 of ₱500 → receipt Before 500 / Paid 200 / Still owes 300, 40%-ish bar; Share; tap an old payment → its receipt; Delete this payment (PIN)

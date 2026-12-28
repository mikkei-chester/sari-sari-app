---
date: 2026-12-28
---
# Deleting a paid customer keeps the peso rows

**Question:** What happens to old records when a paid-up customer is deleted?
**Options:** (a) delete every row; (b) hide the customer; (c) erase who they are, keep the amounts.
**Decision:** (c). Name, phone, notes, utang descriptions and payment references are erased (`deleted_at` is set). Allowed only at a balance of exactly ₱0.
**Why:** (a) would change old days' sales and drawer totals. (b) isn't really deleting. Left behind, and said in the popup: backups made before, and GCash records with their name typed in.
See [[Version 1.11]].

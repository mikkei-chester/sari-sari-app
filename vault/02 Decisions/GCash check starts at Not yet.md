---
date: 2026-12-28
---
# GCash check starts at Not yet

**Question:** After a GCash / Maya sale, what is saved if the owner doesn't answer "Did you see it?"
**Options:** (a) count it as seen; (b) stop Done until they answer; (c) count it as Not yet.
**Decision:** (c) (`receipts.wallet_seen` = 0). It waits in a quiet row on Home.
**Why:** A busy counter must never be blocked, and a payment nobody checked must not look checked. Words never say GCash confirmed it: only the owner looked. Changing GCash ↔ Maya asks again. Old sales are not asked about.
**Limit:** a one-tap sale without a receipt that is changed to GCash later in Transactions isn't asked about.
See [[Version 1.11]].

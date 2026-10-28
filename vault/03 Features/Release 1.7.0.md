---
status: doing
version: 1.7.0
---
# Release 1.7.0

`app.json` 1.7.0 / versionCode 11, branch `feature/1.7`. Mikkei (2026-10-28): "we can ship this for now". Holds everything since 1.5.0 (the 1.6.0 build was never shipped as its own release).

## What's in it
**From 1.6 (2026-10-24 to 2026-10-27):** cartoon icons everywhere (tabs, tiles, Settings, Alerts, setup guide, category icons for products without a photo), bubbles with feelings, Sarry's tap reactions, close-the-day card, Products on Home choices, [[Sarado muna]], [[Selling streak]], weekly summary reminder, mint glow on top + tab bar, big-text fixes, one logo (Sarry's face badge) + splash, utang payer badges, Home screen switches, reminder icon, [[Printable labels for no-barcode items]], [[Fast photo grid for no-barcode items]], [[UX audit 2026-10-27]] fixes, no sample products on a new install, speech bubble fixes, bigger Sarry on Home + Report.

**New in 1.7 (2026-10-27 to 2026-10-28):**
- [[GCash QR with the amount]]: the receipt (Scan to sell, Counter Mode) and Bayad show a QR with the amount inside (step 1 tested with GCash).
- [[Other names for products]] (tested) and [[Sell loose items by amount from Home]] (tested).
- [[Snap to identify]]: Photos for Snap on products without a barcode; a Snap pill on every scanner camera ([[One camera for Scan and Snap]]) → top 3 → Open / Sell 1 / Add. On-device model, about +5 MB model + the library.
- More sheet opens at once (no tile-by-tile fade).
- DB migrations v14 (`other_names`), v15 (`snap_photos`), v16 (`snap_photos.embedding`).

## Known
- Not tested on the phone before the build: checkout QR with the amount, Snap after [[Failed to capture image]], the Snap pill layout, the More sheet speed. Test them on the installed 1.7.0.
- The early `v1.6.0` tag (at `f4c8fd6`) is still on GitHub; Mikkei decides whether to delete it.

## Steps
- [ ] Back up on both phones (DB changes)
- [ ] `eas build -p android --profile preview` (Mikkei runs it)
- [ ] Install over the old app on both phones; data stays
- [ ] Check: Snap the egg → Sell 1; ₱20 receipt with GCash → amount filled in
- [ ] Tag `v1.7.0` on the shipped commit, merge `feature/1.7` into `main`, push (ask first)

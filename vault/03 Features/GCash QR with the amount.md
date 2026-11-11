---
status: doing
version: 1.7
---
# GCash QR with the amount

## What it does (one sentence)
Sarry shows my own GCash / Maya QR with the total already inside, so the customer's wallet app fills in the amount by itself (no typing, no wrong amounts).

## Why the store needs it
Mikkei (2026-10-27): customers type the amount by hand and sometimes get it wrong, or the owner has to say it out loud twice.

## How it works
- My QR picture holds a line of **QR Ph** text (the standard for every PH wallet): pieces of ID + length + value, ending with a 4-character checksum.
- When I choose the QR picture in More → GCash / Maya QR, Sarry reads the code inside it (`scanFromURLAsync` from expo-camera, no camera needed) and saves the text as setting `qr_gcash_text` / `qr_maya_text`. Old pictures: **Read the QR code** button.
- `src/qrph.ts`: `readQrPh(text)` checks it's a real payment QR (checksum must match), `withAmount(text, amount)` adds piece `54` (amount), switches `01` to `12` (dynamic QR) and makes a new checksum (CRC-16/CCITT).
- The new QR is drawn with `react-native-qrcode-svg` (new, uses `react-native-svg`, works in Expo Go), in a white box even in dark mode.

## Step 1 (built 2026-10-27, tested 2026-10-28: GCash fills in ₱10): test on the QR screen
- Checked on the computer: the checksum gives the standard's test value (`29B1`), and a made-up QR with ₱87.50 added passes its own check and a second, separate one.
- Phone test 2026-10-28: GCash on another phone read the amount from the personal QR. Works.

## Step 2 (built 2026-10-28, ⚠ NOT TESTED): use it at checkout
- `src/components/PaymentQr.tsx` (`wallet`, `amount`, `size`, `emptyText`): loads `qr_*` + `qr_*_text`, draws the QR with the amount (`withAmount`) in a white box + "The amount is already in this QR."; no readable text → my QR picture; nothing saved → `emptyText`.
- Used by the receipt (`ReceiptModal`: Scan to sell + Counter Mode, amount = receipt total) and the customer screen's full-screen QR (Bayad and Pay online's Show big, amount = the typed amount or the balance).
- Not changed: Pay online's small preview and **Send QR in chat** still use the picture (no amount).

## Done when
- [x] Step 1 built (tested 2026-10-29: the amount fills in)
- [x] (tested 2026-10-28: works) Phone: More → GCash / Maya QR → Replace (or Read the QR code) → "Test" box → ₱10 → Show QR → scan with GCash on another phone → ₱10 is already filled in
- [ ] Same test with Maya
- [x] Step 2 built (tested 2026-10-29: receipt, Bayad and Send QR in chat carry the amount)
- [x] Phone: ₱20 sale → receipt → GCash → other phone scans → ₱20 filled in; Bayad ₱50 → Show QR → ₱50 filled in (tested 2026-11-12)

## Links
[[Version 1.7 plan]] · [[Smaller buttons, motion, Pay online]]

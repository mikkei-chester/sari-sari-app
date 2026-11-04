---
date: 2026-11-03
---
# Review 1.8.0 (security, bugs, breakable things)

Mikkei asked to trim and review security, bugs and breakable things before 1.8.0. `main` is still at 1.5.0, so 1.8.0 ships ~230 commits (1.6, 1.7 and 1.8) in 116 files. Reviewed by risk, not line by line: security paths, the last three days of work (all untested), open bugs.

## Fixed in this review
- **PIN guesses had no limit** (each digit is checked as typed). Now: after 5 wrong PINs the pad waits 30 s, doubling up to 15 min; kept in secure-store (closing the app doesn't reset it); the right PIN or the fingerprint resets it. `lock.ts` `notePinWrong` / `notePinRight` / `pinWaitSeconds`, `PinPad`.
- **Daily summary export missed GCash & load** in "Cash expected": now two columns + the formula (matches Close the day). `getDailySummary`, `export.ts`.
- **Piece counts read "1,000" as 1** (Mikkei's number pad has a comma key): `parseCount` for stock, alert level, pack pieces, shelf count, shopping quantity.
- Earlier the same day: crash on Save ([[ScreenStackFragment crash after Save]]), Fast Sell tile stuck, tour asks first + round Scan highlight.

## Checked, OK
- Widget buttons (deep links): the lock screen covers any screen they open; Counter Mode replaces the whole app, so they can't get out of it. Sarry Dev has its own link name.
- PIN: a salted hash in secure-store, not in the database or backups; an old plain-text PIN is moved and deleted (`moveOldPin`).
- SQL: every query uses `?` values; the `IN (?, ?)` lists are built from numbers only.
- Utang money paths (Undo, void, Choose products) guarded (2026-11-02 fixes).

## Must do before 1.8.0 ships
1. ✓ Done 2026-11-04 (history + delete with PIN). **GCash & load step 3: list + delete with PIN.** Now a wrong service can only be fixed with the Undo toast (a few seconds); after that it skews the drawer for good. Also show services in Transactions.
2. **Test pass on a new APK** of everything since 2026-11-01 (none of it is tested on the phone), incl. the crash fix and the widget.
3. Confirm the open bugs: [[no protocol assets_models_snapembedder]] (Snap in APKs) and [[The screen (tabs) was removed natively]].
4. Version: `app.json` 1.7.0 / versionCode 11 → 1.8.0 / 12. Merge `feature/1.8` into `main`, tag `v1.8.0` (1.6 and 1.7 were never tagged).

## Known, accepted for now (low)
- Backups are an unencrypted `.db` with customers' names, phones, utang and the QR pictures: keep them in a private Drive folder. A backup password could come later.
- The Error log can contain product names and amounts in error messages; it's only shared by hand.
- The widget opens a second database connection while the app may be writing: at worst a read fails and the widget shows "Open Sarry" until the next refresh.
- A draft (Add Product) restored from a backup on a NEW phone may point at photo files that weren't in the backup (only products' photos are).
- Audit risks still open: 8 (overlapping transactions, unverified), 10 (pack price centavos), 11 (daily backup on old phones).

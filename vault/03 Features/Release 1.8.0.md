---
status: doing
version: 1.8.0
---
# Release 1.8.0

`app.json` 1.8.0 / versionCode 12, branch `feature/1.8`. Build on **Sun 2026-11-01** (EAS free builds come back). Plan: [[Version 1.8 plan]], [[Polish and launch plan]].
If 1.7.0 was never installed on the phones, this build holds [[Release 1.7.0]] too.

## What's in it
- **Live camera** (VisionCamera) in Scan to sell, Counter Mode and Find: no photos taken, instant next scan, the Snap model runs on the camera's own thread.
- **Snap:** hands-free, ask mode, auto-sell earned per item (5 right picks), "Not an item" photos (Settings → Scanning), learned photos visible + Forget, the "Looks like Salt" answer card, guided auto-snap photos, photo coach. ([[Snap that calibrates itself]], [[Snap speed and accuracy]])
- **Selling:** Counter Mode and Scan to sell ask before leaving with unsold items; amount QR on the receipt, Bayad and in chat.
- **Look:** Home polish, mint glow in every header, Sarry's fonts everywhere, empty states, [[UX audit 2026-10-29]].
- **Testers:** Error log, Speed test (More → For troubleshooting).
- DB migrations v17 (learned photos), v18 (`snap_nothing`), v19 (`snap_trust`). **Back up first.**

## Saturday test pass (Sarry Dev, Mikkei's phone + father's phone)
Write down anything that breaks or confuses; fix Saturday, then freeze (no new features).
- [ ] Scan to sell: barcode sells; Snap pill → "Looks like X" card → Tap to sell; "Not it?" chip; None
- [ ] Hands-free: an item Snap knows (5 right picks) sells by itself; a new item asks; face / hand / empty counter never sell
- [ ] Undo after a Snap sale; leaving with items asks Stay / Don't sell / Sold
- [ ] Counter Mode: the same + Exit asks after the PIN
- [ ] Find (Home search → Scan pill): barcode opens the item; Snap → Open
- [ ] Add product → Add photo: guided camera takes 3 photos by itself (front / side / top); "Take it now"
- [ ] Product screen: photo coach line (good / may mix up with X / looks like the counter)
- [ ] Settings → Scanning: "Not an item" photos; Show Snap details (Sarry Dev) shows the readout + Snap test
- [ ] More → Speed test: times appear after using Home / selling / Snap; Add 500 → Home still smooth? → Remove test products
- [ ] Header glow on every screen, light + dark; Extra large text on Scan to sell + Report (fonts changed)
- [ ] Backup → restore on Sarry Dev: Snap still recognizes items after the restore
- [ ] Father: can he sell with Snap without being told how? (what he hesitates on)

## Sunday checklist
- [ ] Back up on both phones (More → Backup), send the files somewhere safe (Drive)
- [ ] Stop `npx expo start`; `git status` clean on `feature/1.8`
- [ ] `eas build -p android --profile preview` (Mikkei runs it). If it fails: paste the error; the local Sarry Dev build worked, so it's likely a release-only setting
- [ ] Install over the old app on both phones; data stays (same EAS key). Never a locally built release APK
- [ ] Quick check: a barcode sale, a Snap sale, Undo, the receipt QR, Report numbers
- [ ] More → Speed test on the real app: Home, a sale, a Snap tap (the real numbers for [[Version 1.8 plan]] step 2b)
- [ ] Tag `v1.8.0` on the shipped commit, merge `feature/1.8` into `main`, push (ask first)
- [ ] APK size (it was 188 MB once: [[APK is 188 MB]])

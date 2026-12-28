---
date: 2026-12-20
status: decided
---
# Store screenshots - two looks

## Question
How should the Google Play pictures look? (row 24 of [[Conversations]])

## Options (picture: `design/store/mock-ups-a-b.png`, upload files from `design/store/build.py`)
- **A: one green ribbon.** One background flows across all six, phones tilted, one card popping out of each screen.
- **B: the notebook.** Ruled paper like the new website, a handwritten note under each headline.

Both use the website's made-up store pictures, and follow the App Store screenshot reel: one background, one sentence each, the app first, then selling, then utang, then what others lack.

## Decision
**A, one green ribbon** (Mikkei, 2026-12-20).

## The upload files (`design/store/google-play/`)
Six screenshots (1080 x 1920) and `feature-graphic.png` (1024 x 500), with an Android status bar. Rebuild with `python design/store/build.py`.

## The screens (`design/store/screens/`)
Retaken 2026-12-20 from Sarry Dev (1.9.0) with a made-up store, "Rosa's Store". The status bar is painted out and a half-scrolled box on Welcome is painted over.

To retake after the app changes:
1. Copy Sarry Dev's database out (`adb exec-out run-as com.mikkei.sarry.dev cat files/SQLite/sari-sari.db`), fill a copy with made-up rows, copy it in with the app closed, and put the original back after.
2. `adb shell wm size 1080x2400` and `wm density 480` for sharp pictures; `wm size reset`, `wm density reset` after.
3. Dev menu: turn "Tools button" off, and on again after.
4. The "Tissue, tap to scan the next item" card only shows after a real scan. It was captured with a temporary `setScanning(false)` after `sellOne` in `handleAgain` (`src/app/sell.tsx`), removed right after.

## Before uploading
Retake them if a release build changes any of these screens.

## Facebook posts (2026-12-21)
Same look for the feature posts, 1080 x 1350 (4:5) with a yellow "NEW IN SARRY 1.10" tag and the phone a bit smaller: `python design/store/build_posts.py` → `design/facebook/1.10/`. Screens `train-snap`, `online-name`, `price-changes` taken 2026-12-21 the same way (steps 1-3 above); the store has real-looking items (Itlog, Asukal 1/4 kilo, Coke Mismo from its barcode) so the posts look like a real store. Pictures with the sugar, flour or salt photo need the photo credit line. Each post has a Sarry sticker (a pose from `assets/mascot` with a white die-cut border, `python design/stickers/make_stickers.py` → `design/stickers/`, all 20 poses): scanning, investigating, listahan. The six Google Play pictures have one too (build.py `STICKERS`): pointing, scanning, listahan, locking, cash, celebrate; the feature graphic has none.

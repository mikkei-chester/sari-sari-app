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

## Before uploading
Compare the screens with the release build. They are the website's made-up sample pictures, not the app itself: Scan to Sell, Sold and Welcome are older (2026-11-09) and enlarged, so a little soft. To replace one, give the build a fresh picture with made-up data.

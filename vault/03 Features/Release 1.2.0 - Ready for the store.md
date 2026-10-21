---
status: done
version: 1.2.0
branch: release/1.2.0
---
# Release 1.2.0 - Ready for the store

Mikkei's plan (2026-10-21) to get Sarry ready for Nanay and Tatay. After this: [[Future Roadmap]].

**Ground rules:** keep the current look (evolve, never redesign); never remove a feature without asking; branch `release/1.2.0`; one item at a time; anything visual → describe first, wait for OK; Mikkei tests on the phone → then commit; ask before any new library; keep the app small.

## Polish
- [x] 1. Inventory: compact cards (many more fit), tap = sell 1, long-press / "⋯" = quantity sheet, no −/+ stepper, category icon instead of initials (Direction A: 3 per row, tested ✓ 2026-10-21)
- [x] 2. Scan feedback: beep + haptic on every good scan; success haptic + animated ✓ on the Sold screen (expo-haptics + expo-audio, `src/feedback.ts`, Settings → Scan sound; ⚠ not tested yet)
- [x] 3. (⚠ not tested) Home: badge only on Low stock; the bell = a plain dot. ~~Remove Fast Sell / More tiles~~ → **undone 2026-10-22**: Mikkei wants all 12 fast operations back (5 tiles + More sheet) for convenience
- [x] 4. (⚠ not tested) Small fixes: plurals (1 item / 2 items), bottom padding above the tab bar, barcode icon for Scan, hide/dim 0% payment rows, "Add puhunan to see tubo" instead of ₱0.00
- [x] 5. (⚠ not tested) Cards: soft shadow, no border; subtle press animation on cards and buttons
- [x] 6. (⚠ not tested) Friendly empty states for empty lists

## New features
- [x] 7. (⚠ not tested) First-time setup: store name, language, optional PIN, short "how to sell" guide (skippable, reopen from Settings)
- [x] 8. (⚠ not tested) Tingi / per-pack: pack unit (case, pack), restock by pack or piece, stock in pieces, puhunan per pack → per piece
- [x] 9. (⚠ not tested, restore test pending) Automatic daily backup (Google Drive or another place), last backup time in Settings, restore tested (options first)
- [x] 10. (⚠ not tested) Simple mode: hides reports, puhunan/tubo, expenses; turning it off needs the PIN

## Before Nanay and Tatay use it
- [x] 11. (speed fix accepted without a re-test; test products removed, test tool deleted) Test with hundreds of fake products (smooth scroll + search), then remove all test data
- [x] 12. (code check done; ⚠ phone look pending) Every screen in dark mode and the largest text size
- [x] 13. (built + installed over 1.1.0 by Mikkei, 2026-10-22) (version 1.2.0 / 4 set, 6 unused libraries removed, expo-asset added; ⚠ Mikkei builds + checks size) Trim the release build size; same package `com.mikkei.sarry` + same signing (installs over 1.1.0, keeps data); version 1.2.0 / versionCode 4
- [x] 14. Git tag `v1.2.0` (release)

---
status: doing
---
# Snap that calibrates itself

Mikkei, 2026-10-29: Snap sold his face, his hand and the empty counter as products. And other stores won't open Snap test to calibrate: Snap has to tune itself and start careful.

## Why it happened
- Snap only asked "which product is this most like?" A face is always most like *something*; above the sure line (0.35) it got sold.
- The empty counter was only learned under 0.2; hands and faces score 0.3–0.5. Undo's "wrong" was kept in memory only.
- Tapping a tile after a wrong snap saved that picture (a face) as a learned photo of the product.

## Steps
1. **"Not an item" photos + Undo forgets the learned photo + Forget learned photos** (built 2026-10-29, ⚠ not tested)
   - DB v18 `snap_nothing` (id, file, embedding). "Not an item" card (`NothingPhotosCard`, up to 8): in Settings → Scanning since 2026-10-29 (it was only in Snap test, which the real app hides).
   - `scoreSnap` scores them as one more "product" (`NOTHING_ID` 0); `resultFor`: the best product must beat it by `tuning.nothingLead` (was `NOTHING_LEAD`) 0.05, else `nothing` = true (no sure / auto-sell / tap-sell). Hands-free: "not an item" → remembered as background. Readout shows "nothing 0.xx".
   - `learnFromSnap` gives back the photo id; Undo on that sale → `forgetLearnedPhoto` (sell.tsx + CounterMode: `learnedSaleRef`).
   - Product screen: "Forget learned photos" (`forgetLearnedPhotos`, asks first).
   - Not done on purpose: Undo does NOT add a "Not an item" photo by itself. Undo also means "it was Salt, not Egg"; saving Salt as "nothing" would block Salt.
1b. **After "face sold as Salt"** ([[Snap sells my face as Salt]], built 2026-10-29, ⚠ not tested): learned photos shown on the product screen (tap to remove); `learnFromSnap(db, id, result)` skips blurry snaps and ones that don't beat "Not an item"; no "very clear at once"; **ask mode by default** (setting `snap_sells_itself`, off; replaces `snap_auto_sell`, covers hands-free too).
2. **Auto-sell earned per product** (built 2026-10-29, ⚠ not tested): DB v19 `snap_trust` (product_id, right_picks). A tile tap on Snap's sure number 1 = +1; another item / None (when sure) / Undo on any Snap sale = 0. `snapKnows(id)` = `EARN_PICKS` (3 since 2026-10-29; was 10, then 5) or more → that item may sell without a tap (hands-free + Snap button). Setting "Snap sells items it knows" (`snap_sells_itself`, on by default now; off = always ask). Product screen: "Snap still asks: N of 3" / "Snap knows this item". Look-alikes stay in ask mode by themselves (a wrong pick resets them). Not done: scoring against "nothing" instead of fixed numbers (moved to step 3). Fix 2026-10-29 (Mikkei: earned items still asked): hands-free also sells an earned item on `tapWinner` (sure + `TAP_LEAD` ahead), not only on `clearWinner`.
3. **Photo coach** (built 2026-10-29, ⚠ not tested): `adviseSnapPhotos(db, productId)` in snap.ts hides each photo in turn and scores it like a real snap. Product Snap card shows one line: "Good photos" (green, with 3+ photos) / "Snap may mix this up with Salt: add 1 more photo from another side" / "A photo looks like the empty counter or a hand" (yellow). Uses the same scoring as Snap (`productScore`, `NOTHING_LEAD`, `COACH_LEAD` 0.05). Not in Expo Go.
   - **Auto-calibrate: after 1.8** ([[Photo coach now, auto-calibrate after 1.8]]): stricter-only, capped, once there are real store numbers.
4. **Guided Snap setup** (empty counter → hand → items), reuses `NothingPhotosCard`.
   - Part built 2026-10-29 (⚠ not tested): **guided auto-snap for item photos** (`SnapCapture` modal from the Snap photos card in Add / Edit / product screen; `SnapPhotoGuide` in snap.ts takes the photo when sharp + still 0.6 s + not the view from before + not like a photo just taken (< 0.92); "Take it now" pill = shutter; 3 steps: front / side / top; saves the 224 box as JPEG + its numbers at once). Expo Go / old builds keep the phone's camera.
5. Later: learn the numbers from real taps / Undos.

6. **No self-selling without "Not an item" photos** (built 2026-11-05, ⚠ not tested): [[Snap sells things it shouldn't without Not an item photos]].
6c. **"No item seen" instead of guesses** (built 2026-12-08, ⚠ not tested): [[Snap suggests a product for a person or a chair]].
6b. **Snap status where you are** (built 2026-11-05, ⚠ not tested): [[Snap status where you are]].
7. **Snap check-up** (part 1 built 2026-12-08, ⚠ not tested: `SnapCheckupCard` in Settings → Snap runs the photo coach `adviseSnapPhotos` on every item with Snap photos, one at a time with "Checking N of M", lists problems first (counter/hand, mixes up with X, too few photos, good), tap a row → that product. Advice only, never changes selling. Part 2 built 2026-12-10, ⚠ not tested: `/snap-checkup` from the card's "Guided check-up": tips → empty counter → hand (saved as Not an item) → each item with 3+ photos once (guess only, nothing sold or learned) → something you don't sell → score "Knew N of M" + "ignored it", saved in `snap_checkup_last` and shown as "Last time". Too dark / busy counter warnings (`DARK_LIGHT`, `BUSY_SPREAD`, first guesses).) Planned, Mikkei picked 2026-11-05: a guided 1-minute flow in Settings: the empty counter and a hand (saved as "Not an item"), then each item once → ✓ knows it / "mixes it up with X: add a side photo"; gives real numbers for 8 and 9.
8. **Lighting correction** (planned, picked): even out color (night bulb vs daylight) before comparing; every saved Snap photo re-processed the same way; measured before/after with the check-up.
9. **Each item's own sure line** (planned, Claude's call): from the check-up's numbers, stricter only, capped (replaces the old "auto-calibrate").
10. Later, if 7–9 aren't enough: a small decision layer learned on the phone from the store's own photos and confirmed sales.

11. **Learn better** (Mikkei said start, 2026-12-19). Built, ⚠ not tested with real items: [[Snap keeps different photos and remembers mix-ups]]. Still to do: a way to teach Snap an item it missed ([[Snap throws away its corrections]]), waits for Mikkei's OK on the look.

## Done when
- [ ] Step 11 tested with real items
- [x] Step 1 built
- [x] Step 1b built (ask mode, visible learned photos, learning guard)
- [x] Step 1 tested: face, hand, empty counter are never sold (2026-10-29)
- [x] Step 2 built (⚠ not tested)
- [x] Step 3 photo coach built (⚠ not tested)
- [x] Step 7 part 1: check-up list for every item built (2026-12-08, ⚠ not tested, needs Sarry Dev / APK)
- [ ] Step 7 part 1 tested on the phone
- [x] Step 7 part 2: guided check-up with a score built (2026-12-10, ⚠ not tested, needs Sarry Dev / APK)
- [ ] Step 7 part 2 tested; first score written here as the baseline
- [ ] Auto-calibrate (after 1.8), step 4 rest

Links: [[Snap to identify]], [[Version 1.8 plan]], [[Polish and launch plan]]

## 2026-11-11: safer passes, photo trust (⚠ not tested on the phone)
- [x] Hands-free live waits by time: agree over 0.5 s, re-arm after 1 s away, "not sure" frames don't count as away (no double-sell)
- [x] Undo on a live hands-free sale remembers that view as "nothing here"
- [x] Habit bonus only orders the choices; it can't decide a sale
- [x] Margins tunable (`nothingLead`, `tapLead`, `knownLead` 0.1 for earned items)
- [x] Broken photo data skipped (not a crash), library in memory (faster frames)
- [x] Photo trust: doubtful learned photos left out; Snap test shows a Photo check + suggests the Not an item margin
- [ ] Mark doubtful OWN photos on the Snap photos card (`doubtfulOwnPhotos` is ready)
See [[Snap passes - time, raw scores, photo trust]].

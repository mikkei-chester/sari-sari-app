---
status: doing
---
# Train Snap

Mikkei, 2026-12-19: a gamified way for Snap to learn, for store owners. Built the same day: Settings → Snap → Train Snap → Play ([[Train Snap - game plus shelf]]).

## The idea
Sarry asks for an item, you show any side, Snap guesses.
- Right on a new side: the item gets a dot. 3 different sides right = "Snap remembers it".
- Wrong: one tap teaches it that side.

## The two directions in the mockup; both got built, B is the opening screen
Mockup: `design/train-snap/index.html` (playable)
- **A. Fool Snap** (Claude's pick): Start, 5 items chosen by Sarry, result.
- **B. Fill the shelf**: a shelf of items, tap one to train it.

## Rules
- Claude's proposal: no random prizes, spins or near-misses. They reward careless photos and can hurt people who gamble.
- Snap guesses BEFORE it learns from a photo.
- Dots never let Snap sell by itself. That still needs 3 right picks at the counter.
- Opens from Snap settings, never on a selling screen.

## Done when
- [x] Mikkei picked: both, the game first, then the shelf
- [ ] Baseline score from the guided check-up ([[Snap that calibrates itself]])
- [x] First version built and tested on Sarry Dev (not with real items)
- [ ] Mikkei plays a round with real items; check that turning an item gives a dot and the same side doesn't (`SAME_SIDE` 0.85 is a guess)
- [x] Dots only mean sides in Train Snap; right picks at the counter are in words on the product page and Scan to sell
- [ ] Check-up score compared after a few rounds

## Ideas from Mikkei, 2026-12-19 (the rest proposed, not built)
- ✓ Built: Train Snap in All tools, can be put on Home, and "Train this item" in an item's Snap photos ([[Choose your own Home tools]]).
- ✓ Built 2026-12-20: Back goes to the shelf, a calm end when everything was skipped, search on the shelf (more than 9 items).
- ✓ On trial since 2026-12-20: a green line around the item itself, a moment after a right answer ([[Outline around the item - MagicTouch tested]]). No clear item = the box stays.
- The frame wraps the item, so the owner sees Snap has it. Tried a simple rule (what differs from the edge color) on the 4 Snap photos in Sarry Dev: found nothing on the 3 real Wallet photos, and a wrong corner on the dim one. Wrapping needs a second small model; test its speed and size first.
- ✓ Built: the frame reacts. The picture Snap looked at stays in the box; a green ring + ✓ name when it's right, white corners + "Wallet?" when it's wrong or not sure. It goes around the box, not the item's own shape (that's the outline model above).
- ✓ Built: friendlier words, no more "fool Snap" ([[Train Snap words - remembers, not knows]]).

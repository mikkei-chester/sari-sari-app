---
status: todo
---
# Train Snap

Mikkei, 2026-12-19: a gamified way for Snap to learn, for store owners. Design only, waits for Mikkei's pick.

## The idea
Sarry asks for an item, you show any side, Snap guesses.
- Right on a new side: the item gets a dot. 3 different sides right = "Snap knows it".
- Wrong: you fooled it, and one tap teaches it that side.

## Two directions (`design/train-snap/index.html`, playable)
- **A. Fool Snap** (Claude's pick): Start, 5 items chosen by Sarry, result.
- **B. Fill the shelf**: a shelf of items, tap one to train it.

## Rules
- Claude's proposal: no random prizes, spins or near-misses. They reward careless photos and can hurt people who gamble.
- Snap guesses BEFORE it learns from a photo.
- Dots never let Snap sell by itself. That still needs 3 right picks at the counter.
- Opens from Snap settings, never on a selling screen.

## Done when
- [ ] Mikkei picked A or B
- [ ] Baseline score from the guided check-up ([[Snap that calibrates itself]])
- [ ] First version built and tested
- [ ] Check-up score compared after a few rounds

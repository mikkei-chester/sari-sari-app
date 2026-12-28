---
date: 2026-12-19
---
# Train Snap - game plus shelf

## Question
Mikkei: make teaching Snap feel like a game, maybe with something like gambling. Which of the two mockups, and would a showcase make the app heavy?

## Options
- A: "Fool Snap", a 5-item round.
- B: "Fill the shelf", a showcase of the store's items.
- Both.

## Decision
Both (Mikkei): the shelf opens first, Start plays a round, tapping an item trains only that one.
- A dot = Snap got a NEW side right, before learning from that picture. Saved in `snap_dots` (v21) as the view's numbers; a view at least 0.85 alike (`SAME_SIDE`) is the same side.
- A side you just taught gives no dot in the same round.
- No random prizes or spins. Dots never let Snap sell by itself.
- The inventory stays. Mikkei mentioned a shelf could replace it one day, only as a thought.

## Why
The surprise is already in the game: will Snap get it? Random prizes would reward careless photos. The shelf only shows pictures and draws the rows near the screen, so it doesn't run the Snap model.

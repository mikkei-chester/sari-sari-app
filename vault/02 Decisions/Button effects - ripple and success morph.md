---
date: 2026-11-03
status: decided
---
# Button effects: ripple and success morph

## Question
Mikkei wanted unique effects when pressing buttons ("do your magic"). Checked against the motion skills in `website/.claude/skills/` (Emil Kowalski: animate by how often it's seen; every animation needs a purpose; hold-to-confirm for destructive actions).

## Options
- A: Android's ripple from the finger + a success morph (✓ Saved) on Save.
- B: a shine sweep + glow on green buttons, "+₱10" floating up on a sell tap.
- Extras offered: hold to confirm, haptic tick, tab bar pop.

## Decision
A (Mikkei's pick). Extras left to me: none of them.
- Ripple on `Button` (always clipped) and `ListRow` (square), via `PressableScale`'s new `ripple` prop. Not on product cards or Home tiles: their rounded corners aren't clipped (the count bubble sticks out), so the ripple would show square corners.
- `Button` `done` / `doneTitle`: ✓ "Saved" for ~0.45 s in Add / Edit Product and GCash & load, then go on. Save is guarded against a double tap (`saveOnceRef`), since the morph keeps the button visible a moment longer.
- Skipped: hold to confirm (the dangerous actions already need the PIN, and Delete all also needs typing DELETE), haptic tick (sales already buzz; ticks everywhere would blur that), tab pop (tabs are tapped dozens of times a day).

## Why
Native ripple is instant and costs nothing at the counter; the morph says "it worked" at the moment it matters. Decoration on things tapped all day would slow the counter down.

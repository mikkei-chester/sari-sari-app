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

## Round 2 (same day): from UI Motion Prompts
Mikkei sent https://nameless-water-00e7.z66nry86gf.workers.dev/ (a paid pack of 378 animation prompts; only the names were read, nothing copied). Picked by Sarry's rules (quick, no bounce or loops, by how often it's seen, a purpose for each):
- Built: **Check Draw** (`CheckDraw` in "✓ Saved"), **Sliding Thumb** (`SlidingSegment`: Report Today / 7 / 30 days, GCash & load kind), **Key Ripple** (PIN keys).
- Round 3 ("do more magic"): **Badge Hop** (`Hop`: Scan to sell / Counter Mode totals), **Shake Input** (`Input` `shake` + `error`: GCash & load, Bayad, Add utang; no popup), **Chevron Rotate** (`Chevron`), **Progress Steps** (`StepBar` in Add Product).
- Not for Sarry: Glow Pulse (loops), Jelly Squish / Spring Press (bouncy), Magnetic Pull (needs a mouse), Confetti (Sarry has her own celebrations), Fly to Cart (slow at the counter).
- Round 4 (2026-11-04, Mikkei: "go ahead"): every "wrong input" popup is now a shake + the reason under the box (`Shake` wrapper for plain boxes). 17 popups on 8 screens: Add / Edit Product (with a jump to the right page), new customer, other amount, sell by amount, shelf count, shopping list (both sheets), Close the day, expenses, Bayad, Add utang, GCash & load.

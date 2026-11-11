---
date: 2026-10-29
---
# Header glow and Snap answer card

## Question
Mikkei (2026-10-29): (1) Snap's 3 equal tiles feel cluttered: can it pinpoint one answer with reassuring words? (2) Home has the mint gradient, the other screens don't: weird. (3) Can adding Snap photos be guided and automatic?

## Options
- Snap answer: **A · Top pick + 2 small** (big card for the best guess, other 2 as chips, fixing a wrong guess stays 1 tap) · B · One answer only (others behind "Not this one", 2 taps).
- Glow: **A · Glow in every header** (set once in the layouts, content stays plain) · B · Tall glow like Home on every screen (~25 screens, behind forms too).
- Snap photos: **A · Auto-snap with steps** (takes the photo when still + sharp + new, shutter as backup) · B · Guided, you tap (checks each photo after).

## Decision
A for all three (Mikkei picked the recommended ones). Built: Snap answer card (`SnapChoices`, Find's `SnapResults` sheet ordered the same way: best first and filled, "Not it?" + outline buttons) and `HeaderGlow`. Auto-snap: next step ([[Snap that calibrates itself]] step 4 / guided setup).

## Why
The counter wins: one clear answer reads at a glance, and a wrong guess is still fixed in one tap. The header glow ties every screen to Home without making lists and forms harder to read.

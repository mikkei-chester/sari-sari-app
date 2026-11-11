---
date: 2026-11-11
---
# Snap passes: time, raw scores, photo trust

**Question:** how to stop Snap selling twice or selling the wrong thing, found in the 2026-11-11 review of every pass a snap goes through.

**Options:** tweak the numbers only; or change what the numbers measure.

**Decision:**
- Hands-free counts **time**, not frames (frames come ~12 a second, 3 frames was 0.25 s).
- Safety decisions use the **raw** likeness; the habit bonus only orders the 3 choices.
- The margins are **settings** (`nothingLead`, `tapLead`, `knownLead`), Calibrate suggests `nothingLead` from the Not an item photos.
- **Photo trust:** a learned photo that looks more like another item or like Not an item is left out. Own photos are never dropped, only reported.
- Photo data lives in an **in-memory library**, refreshed when photos or products change.

**Why:** the habit bonus (0.04) was almost as big as the safety margins (0.05); learned photos could drift; every frame re-read all photo data. All values are first guesses: tune with the Sarry Dev readout and Snap test.

Links: [[Snap that calibrates itself]], [[Snap sells my face as Salt]], [[2026-11-11]]

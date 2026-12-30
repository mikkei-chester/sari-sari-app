---
date: 2026-12-30
---
# Streak badge prompt for ChatGPT

For [[Conversations]] row 21 (chunky badge frames). ChatGPT draws **only the frames**: the app keeps Sarry's real pictures and writes the number, so Sarry can't drift off-model. Builds on [[Streak badges - Sarry poses]].

**Attach:** the 5 files in `assets/streak-badges/`.

**Status:** replaced. Mikkei picked painted badges instead (in the app since 2026-12-30), so this flat frame prompt is kept only for history. See [[Achievement badge prompt for ChatGPT]] for new badges.

## Prompt

```text
Design streak badge frames for Sarry, a store app for small sari-sari stores in the Philippines. A badge is earned after selling 3, 7, 30, 100 and 365 days in a row.

Attached: 5 pictures of Sarry, one for each badge (flag = 3, calendar = 7, coins = 30, trophy = 100, crown = 365). They show the drawing style and what will sit inside each frame. The app uses these exact pictures, so do not restyle Sarry.

HOW A BADGE IS PUT TOGETHER
The app stacks three layers: your frame, then Sarry's picture inside it, then the day number, which the app types itself. You draw only the frame.

STYLE
- Chunky, toy-like game reward: a thick solid body with a darker bottom edge, so it looks raised.
- Match Sarry: flat colors, thick even dark brown outline (#2B1F1A), one darker shade, one small white shine.
- No gradients, 3D render, glow, drop shadow, realistic metal or textures.
- Original artwork. Do not copy the badges of Duolingo or any other app.
- The frames have no faces, eyes or limbs. Sarry is the only character.

EVERY FRAME
- Square, 1024 x 1024, transparent background (if that is not possible, solid magenta #FF00FF, with no magenta in the art).
- A large flat window in the upper part, filled with a pale tint, big enough for Sarry's head, shoulders and prop.
- A wide blank number plate overlapping the bottom, at least a quarter of the badge's height. No numbers, letters or words.
- The window and the plate are the same size and position on every frame.
- Still clear at 96 pixels wide.

TIERS
- 3, 7 and 30 days: green (#1B7F4B, window tint #E8F5EE).
- 100 and 365 days: gold (#F6B93B, pale gold window).
- Each step is a little richer than the one before, with one more simple detail on the edge, so the difference shows without reading the number. 365 is the grandest.
- Locked: a plain gray frame (#EEF0EF and #C9CCC9) with a small padlock on a top corner.

STEP 1 (do this now, then stop)
Show two clearly different directions for the frame shape. For each, make one preview sheet with the 7-day badge, the 100-day badge and the locked badge, with Sarry inside, shown large and again at 96 pixels, on cream (#F8F5EF) and on dark (#161918). In the preview only, write a sample number on the plate. Then wait for my choice.

STEP 2 (after I choose)
Deliver 6 empty frames, one image each, with no Sarry and no numbers: badge-03, badge-07, badge-30, badge-100, badge-365, badge-locked.
```

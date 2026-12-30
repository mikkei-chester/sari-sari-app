---
date: 2026-11-08
---
# Streak badges - Sarry poses

## Question
The 8 streak badges all used the same flame. What should each milestone show?

## Options
1. Hand-drawn SVG objects (flag, calendar, star...), objects only.
2. Sarry herself in a different pose and expression per milestone, made in Manus from the real Sarry frames.
3. Reuse the 20 existing mascot poses.

## Decision
Option 2. Manus took 3 rounds (first try: wreath frame and anime eyes, second: shop scenes and one face, third: usable). Cropped to head, shoulders and prop, 256 px WebP.

## Why
Mikkei wanted milestones that mean something and a Sarry that looks like Sarry. Numbers are NOT in the pictures: the app writes "7 days" under each badge (crisp, translatable). Small files: the full 1024 px PNGs were 330 KB each, the WebPs are about 12 KB.

Known flaw: the 30-day awning sat on her head like horns. Outlines are a bit thinner than the real Sarry's. Originals kept in `assets/stuff/sarry-milestone-poses/`. Related: [[Streak on its own page]].

## Round 2 (2026-11-09): simpler, one system
Mikkei showed 6 reference badge sets (guruPAUL, flame tiers, Duolingo...). Chosen: **A, Sarry in a frame** (reuse the art, no new drawings). Option B (drawn store-tag icons) kept as an idea only.
- **5 badges, not 8:** 3, 7, 30, 100, 365 (`STREAK_MILESTONES`). Dropped 14, 60, 200. The awning pose is gone; the coins pose is now the 30-day badge.
- **One tile for all:** rounded square with a colored border. Green for 3, 7, 30; gold for 100, 365 (`isGoldBadge`); gray with a lock when not earned.
- **The number is the hero:** a ribbon pill over the bottom of the tile, "days" small underneath.
- Why: 8 different scenes read like a sticker sheet; the references use one shape and let color and number say the tier.
- Left: the picture is still a full head-and-prop crop; a tighter head-only crop could come later if it looks small on the phone.

## Round 3 (2026-12-30): painted badges
Mikkei picked painted Sarry in scalloped frames (made with ChatGPT): frame, pose and blank plate are one picture, green / gold / one gray locked picture. The app writes the number on the plate. Replaces the rounded tile and ribbon. Pictures: `assets/streak-badges/sarry-*.webp`.

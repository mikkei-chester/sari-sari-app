---
date: 2026-11-04
---
# Day closed: the store shutter

## Question
Mikkei: after Close the day, the screen should animate something "like in a videogame", a unique "Day closed" moment.

## Options
1. **Store shutter**: a sari-sari roll-down shutter comes down over the screen, lands with a thud, a SARADO sign drops onto it, the day's numbers tally in one by one.
2. **Level complete card**: DAY CLOSED title slides in, Sarry pops up, numbers tally on a green card, a seal stamps on when the drawer matches.

## Decision
Option 1 (`src/components/DayClosedShutter.tsx`). It replaces the day's story popup (and the plain message when Sarry is off) with the same facts: sales, items, tubo (hidden in Simple mode or without puhunan), best seller, drawer result, Share, Done ("Pahinga na."). Sarry appears on it only when she's on.
- The one long animation in Sarry (~2.5 s), allowed because it happens once a day. Tap anywhere skips to the end; "Remove animations" opens it finished.
- Short drawer: same shutter, red line + hint, Sarry worried. No celebration.
- Done rolls the shutter up, then the Close the day row's ✓ draws and ripples ([[Livelier scanning, selling and checks]]).
- New haptic `thud()` (heavy) when it lands; a small tick per row.

## Why
Only a sari-sari store app could have a SARADO shutter, so it feels like Sarry's own. It ends the day like a game's level, without slowing anything people do many times a day.

## Update 2026-11-05: the classic sari-sari window (wood)
After seeing the metal shutter on the phone, Mikkei asked for a classic sari-sari style instead ("if I don't like it, revert"). Now `LOOK = "wood"` in `DayClosedShutter.tsx`: a green-and-white striped awning stays on top, the wooden window panel swings DOWN on its top hinge (3D `rotateX` with `perspective`), a hand-lettered cardboard sign (SARADO · Bukas ulit bukas · the date) hangs from a nail, the padlock clicks on a hasp at the window sill. Same timeline, rows, tip and buttons. Matches the website's tindahan window ([[Website look - tindahan window hero]]). New theme colors: `wood`, `woodLight`, `woodDark`, `cardboard`, `marker` (light + dark).
**To revert:** change `LOOK` to `"metal"` (the metal shutter is still all there).

## Update 2026-11-05 (later): back to metal
Mikkei tried the wood window on the phone and went back to the metal shutter ("I like the animation of it"). `LOOK = "metal"`; the wood look stays in the file for now.

## Update 2026-11-05: sound, impact, DAY badge, TAMA stamp
Mikkei picked 3 of 4 upgrades (not the drum / sheen / rivets):
- **Sound** (only with the Scan sound setting on): a rattle while it rolls (speeding up), a clang when it lands, a padlock click; the rattle again going up. Made from math by `scripts/make-shutter-sounds.py` (no recordings, small WAVs in `assets/sounds/`), played by `playShutterSound` in `src/feedback.ts`; tap to skip stops the rattle.
- **Impact:** the whole screen jolts 3 px once as it lands (with the thud), and dust puffs out under the rail (6 dots, 0.55 s).
- **DAY badge:** a yellow "DAY 12" sticker on the sign = the selling streak (`getStreak`, includes today once something sold; no badge on a quiet day).
- **TAMA stamp:** when the drawer matches, a "TAMA ✓" stamp thumps onto the card's top-right corner after the last row (press-in, no bounce; a medium bump `stampBump`). No stamp when short or over.

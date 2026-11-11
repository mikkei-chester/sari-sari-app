---
date: 2026-11-04
---
# Motion lab: our own effects, with Sarry's motion rules

## Question
Mikkei pasted a prompt for a home-made animation library (tab bar variants, loaders, done states, inputs, controls) with springs, a dark purple theme (#0F0F17, #7C5CFF → #4FC3F7) and Reanimated v3, plus a list of ready-made options (Moti, Lottie, Rive, @gorhom/animated-tabbar). They didn't buy the UI Motion Prompts pack. Also: install the ui-ux-pro-max skill.

## Options
1. Build it as written: springs, the purple theme, new libraries.
2. Build the same set of effects ourselves, inside Sarry's look and motion rules, on a Sarry Dev-only preview screen, then pick.
3. Use ready-made libraries (Lottie / Rive / Moti) for the effects.

## Decision
Option 2. `src/components/motion/tabbar/` (one `TabBar` with 10 `variant`s) and `src/components/motion/loaders/` (11 loaders), previewed on `/motion-lab` (Speed test → Open the motion lab, Sarry Dev only). Nothing in the real app uses them until Mikkei picks.
- Kept from the prompt: the folders, typed props, usage examples and comments, transform + opacity only, a preview screen, stop for review.
- Changed: ease-out timing instead of springs (Mikkei found springs "prolonged", 2026-10-24); colors from `src/theme.ts` (light + dark), not the purple theme; Reanimated 4.5 (what SDK 57 has), not v3. With "Remove animations" on, things stand still at their end state instead of fading (DESIGN.md §8).
- Skeletons wait 250 ms before showing, so [[No skeletons - placeholders and measure first]] still holds for quick loads.
- frosted-glide fakes the frosted look: real blur needs expo-blur (a new library, not asked for).
- No Moti, Lottie, Rive or tab bar libraries ([[Own design system, no UI library]]; APK size).
- ui-ux-pro-max (MIT, commit `ccce51c`) copied by hand into `.claude/skills/ui-ux-pro-max/` after reading it (local Python search over spreadsheets, no network). Like [[Impeccable and Emil as read-only checklists for the app]], [[sarry-design]] wins any conflict (it prefers springs; Sarry doesn't).

## Why
Mikkei wants the effects, and their own rules (no springs, quick motion, one green look) are what make Sarry feel calm at a busy counter. A preview screen lets them judge on the phone before anything reaches the store.

## Update 2026-11-04 (later): livelier tab bars
Mikkei couldn't see some effects and asked for tab bars that feel "livelier, accommodating, a bit addicting". Using Emil Kowalski's skill:
- Every variant now gives the same tap reward: a light haptic tick (`keyTap`) and the icon dips to 85% then pops back with ONE small overshoot (`easeOutPop` in `src/motion.ts`), ~300 ms. One overshoot, no wobble, so it isn't the springy "prolonged" feel Mikkei disliked. Only for the tab bar, not Sarry or popups.
- Slides use Emil's stronger ease-out (`easeOutStrong`).
- New: `color-sweep` (tabs light up exactly where the pill passes: the lit row drawn twice inside a sliding window) and `pop-ripple` (circle pops in + ring spreads out). Faint ones made bolder (worm, dot, lamp, trail, spotlight, lens).
- If one goes into the real bar, DESIGN.md §8 gets a line about the tab bar's overshoot.

## Update 2026-11-05: picks made, lab removed
Mikkei's picks: tab bar **color-sweep** (keep its shrink-and-pop), loaders **Hourglass** and **shimmer-text**, skeleton **pulse**, **step status**. Everything else (9 tab bar variants, 6 loaders, the shimmer skeleton, the progress bar) and the `/motion-lab` screen were deleted. Used now: shimmer on Snap's "Looking...", Hourglass on Backup → Shrink old photos and in the Speed test. Skeleton pulse and step status stay as unused components (screens load fast; backup has no real steps).

## Update 2026-11-04 (later still): in the real tab bar
Mikkei wanted the effect on the real switch between Home, Utang, Report and More, not only in the lab ("useless" where you can't see it). The bar is now our own (`src/components/SarryTabBar.tsx`, via `tabBar` in `(tabs)/_layout.tsx`): color-sweep + tick + pop, and the page shifts in 220 ms from the side you moved toward (react-navigation's built-in `shift`, off with Remove animations). The bar never leaves the screen, so the whole effect is seen. Recorded in DESIGN.md §8.

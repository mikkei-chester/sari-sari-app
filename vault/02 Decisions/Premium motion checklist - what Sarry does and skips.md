---
date: 2026-11-06
status: decided
---
# Premium motion checklist: what Sarry does and skips

## The question
Mikkei pasted a "what makes an animation feel premium" list (springs, haptics, press feedback, gestures, shared elements, stagger, skeletons, restraint) and asked: does Sarry have these, and should we use Rive or LottieFiles?

## Options I considered
- **A: Follow the list as is.** Springs, shared element flights, staggered cascades, skeletons everywhere.
- **B: Keep [[Motion System]]** (the counter stays instant, the day has moments) and only take what fits a real store counter.
- **C: Add Rive (interactive Sarry) or LottieFiles (premium packs).**

## Decision
B for now. C is not decided: Rive is parked as an idea, Lottie is a no.

| Item | Sarry today |
|---|---|
| Springs | No, on purpose: ease-out curves, one small overshoot on the tab bar only |
| Haptics | Yes (`src/feedback.ts`: keyTap, scanOk, scanError, saleDone, thud) |
| Press feedback | Yes (`PressableScale`, 0.95 to 0.97) |
| Gesture motion | Yes: `SwipeRow`, and `Sheet` drags down to close (drag area, flick, dim layer follows). Close button stays outside the drag area |
| Shared element transitions | No: "fly to the drawer" was dropped as too busy |
| Staggered entrances | Light `listFade(index)` on the first 12 rows only |
| Skeleton shimmer | Built (`SkeletonPulse`), unused: screens load in 0.05 to 0.2 s, see [[No skeletons - placeholders and measure first]] |
| Restraint 200 to 350 ms | Yes: Tap, Change and Moment levels |

## Why
Sarry is used hundreds of times a day at a counter: motion must never make the next tap wait. Mikkei also dislikes springy and looping motion.

- **Rive:** could make Sarry react to state (happy after a sale, sleepy on a quiet day). Needs `rive-react-native`, which does not run in Expo Go, so it means a dev build or APK. Also loops, which the motion rules avoid. Revisit only if we do a dev build anyway.
- **Lottie:** works in Expo Go (`lottie-react-native`), but stock premium files will not match Sarry's flat one-palette art (no faces, no limbs, adult store owners) and are mostly loops.

## When I'd revisit this
If we move to a dev build for another reason, try one Rive Sarry on the welcome screen. If real users say the app feels flat, try a spring on one Moment (sale done) and test on Dad's phone.

---
updated: 2026-11-06
---
# Sarry's motion system

The one place that says how Sarry moves and why. Tokens and exact numbers live in `design/DESIGN.md` §8 and `src/motion.ts`; this note is the map. Built 2026-11-04/05 from Mikkei's motion brief, Emil Kowalski's rules and ui-ux-pro-max's checklist. See [[Motion lab - own effects with Sarry's motion rules]], [[Livelier scanning, selling and checks]], [[Day closed - the store shutter]].

## A. The idea in one line
**The counter stays instant; the day has moments.** Three levels, and every animation belongs to exactly one:

| Level | When | How long | Feel |
|---|---|---|---|
| **Tap** | every press, scan, sale (hundreds a day) | ≤ 160 ms, never waits | answers the finger |
| **Change** | something moves, appears, counts (tens a day) | 180–320 ms | shows what changed and where |
| **Moment** | sale done, bayad, day closed (a few a day) | up to ~3 s, always skippable | a small reward |

Rules for all three: only transform + opacity; ease-out (things arrive), never ease-in on UI; at most ONE small overshoot (`easeOutPop`, tab bar only), no wobble, no springs on Sarry, no loops except loaders; nothing blocks a tap; plays only where it's SEEN (never behind a popup or on another screen); "Remove animations" = the end state at once.

## B + D. What moves, screen by screen
Class: **E** essential feedback · **H** helpful guidance · **D** delight · (nothing decorative-only made the cut)

| Screen | Interaction | Level | Class |
|---|---|---|---|
| Everywhere | Press shrink 0.95–0.97 (`PressableScale`) | Tap | E |
| Tab bar | Tick + color-sweep pill + icon pop; page shifts in from that side | Change | E/D |
| Scan / Counter Mode | Corners lock on + green flash | Tap | E |
| | Sold card rises, ✓ draws; wrong code ✕ shakes | Change | E |
| | New basket row slides in; price rolls up/down | Change | H |
| Home | Card ✓ draws, "−1" floats up, stock rolls down | Tap/Change | E/D |
| | Undo: grey "+1" sinks in, stock rolls up, ↺ turns back | Change | E |
| | Restock: green "+12" rises | Change | H |
| Receipt | ✓ draws + two rings ripple | Moment | D |
| Bayad | ✓ draws, purple ripples, balance counts DOWN | Moment | E/D |
| Report | Close the day → the store shutter (below); row ✓ ripples after | Moment | D |
| Forms | Wrong box shakes with the reason under it | Tap | E |
| Shopping list | Tick pops, check + strike line draw, row drops after 0.45 s | Change | E |
| Sheets / popups | Slide up 250 ms / `popIn` 160 ms, close at once; sheets also drag down to close (top of the panel, far drag or flick, dim layer follows) | Change | E |
| Lists | First screen fades in (≤ 12 rows), nothing while scrolling | Change | H |
| Money | Counts to its new value (300 ms) | Change | H |

## C. Signature interaction
Three original ideas were weighed:
1. **The store shutter (SARADO)**: closing the day pulls down a roll-down shutter, the padlock clicks, the sign drops, the day's numbers tally in. A ritual only a sari-sari store has.
2. **The color-sweep counter bar**: tabs light up exactly where a pill passes (a tab bar that "paints" itself).
3. **Fly to the drawer**: a sold item's price flies from the card into the money card.

**Chosen: the store shutter.** It's the only one tied to the store's own life (it happens once a day, so it can take its time), it's honest (a short drawer isn't celebrated), and it carries real use: the day's numbers and one tip for tomorrow. Tap anywhere skips; the back button closes; screen readers get the same rows as text; "Remove animations" opens it finished. #2 also shipped (the tab bar); #3 was dropped: two things flying on Home per sale is busy, and the −1 already shows the sale.

## E. Tokens (src/motion.ts, src/feedback.ts)
- Time: `QUICK_MS` 160 · `MOVE_MS` 220 · press in 130 / out 240 · sheets 250 · `popIn` 160 · roll text 160 · money 300.
- Curves: `easeOut` (cubic) · `easeOutStrong` (0.23, 1, 0.32, 1) · `easeOutPop` (0.34, 1.45, 0.64, 1; tab bar only) · `easeInOut` (loaders).
- Entrances: `popIn`, `listFade(index)`.
- Pieces: `CheckDraw`, `RollText value`, `FloatUp`, `RippleRing`, `ScanCorners`, `Shake`, `Hop`, `Money countUp/from`, `TickCircle` / `StrikeText`, `SarryTabBar`, `DayClosedShutter`.
- Haptics: `keyTap` (tick) · `scanOk` · `scanError` · `saleDone` · `thud` (shutter).

## F. Priorities
- **Must-have (done):** press feedback, scan lock-on, sold/undo/restock feedback, wrong-input shakes, reduce-motion everywhere.
- **Strongly recommended (next):** a focus ring on the text box being typed in; test everything on Dad's phone (the slowest one).
- **Loaders (picked 2026-11-05, Motion lab removed):** `ShimmerText` on Snap "Looking...", `Hourglass` on Backup → Shrink old photos and the Speed test. `SkeletonPulse` and `StepStatus` are kept but unused: no screen is slow enough, and backup has no real steps to show.

## Cut on purpose
| Idea from the brief | Why not |
|---|---|
| Horizontal time selector | Sarry has no alarms or timers; the one date (utang promise) is fine with the phone's own picker |
| Drag-and-drop / reordering | Nothing in the store is reordered by hand |
| Ambient backgrounds, particles, blobs, parallax, time-of-day themes | Costs battery and readability at a bright counter; Mikkei disliked looping motion |
| Glass / blur | Needs expo-blur (APK size) and is slow on big surfaces |
| Skeleton loaders | Screens load in 0.05–0.2 s ([[No skeletons - placeholders and measure first]]); the lab's skeletons wait 250 ms if ever needed |
| Animated list reordering / exits | Overlapped rows in a FlatList before ([[Shopping list rows overlap after a swipe]]) |
| Empty-state ambient motion | Sarry has no loops; empty states stay still and say what to do |

## G. Risks
- Many small animations on a slow phone: all run on the UI thread (Reanimated), but test with 500 products (Speed test → add test products).
- Haptics on every tab change and row tick: if it feels like too much, `keyTap` is the one place to tone down.
- The shutter is a full-screen Modal: check the back button and Extra large text (it scrolls).

## H. How to test
On the phone, in light AND dark, Normal AND Extra large text, then once with Android's "Remove animations" on:
1. Switch every tab; scan a known code, an unknown code, the same code twice; Undo.
2. Home: tap-sell fast 3 times; Undo from the bar and from the toast; Restock 2 products.
3. Bayad part and full; Close the day (matches, short, quiet day), tap to skip once.
4. Shopping list: tick and untick.
5. Speed test page: Home / Report load times shouldn't change.
A short screen recording beats a screenshot for judging motion.

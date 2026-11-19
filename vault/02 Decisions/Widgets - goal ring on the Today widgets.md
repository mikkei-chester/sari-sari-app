---
date: 2026-11-19
status: decided
---
# Widgets - goal ring on the Today widgets

## Question
Mikkei asked for the widgets to be "more aesthetic" and sent two references (an iOS widget grid, a weather Widget UI kit; see [[Design References]]). Which look?

## Options
- **Now:** the store's-day look ([[Widgets - the store's day plus the awning]]).
- **C, bold color:** every widget a full card in its job color, white words, big icons.
- **D, soft glass:** see-through cards, calm type, goal rings.
- **Now + D's ring** (picked).
Previews: https://claude.ai/artifact/Es6JYngzyQSK4pEXSgkQ3m (C / D), https://claude.ai/artifact/1dGMsnZh27EGLDNJiEdz9J (Now + ring).

## Decision
Keep the current look and add D's goal ring (Mikkei: "the current is good but incorporated with the ring", then "build the ring"):
- Big Today: a 70 dp ring around Sarry (50 dp inside), filling clockwise toward the daily goal; "43 sold · 64%" in words.
- Small Today: a 22 dp ring at the end of the title row.
- Ring color by moment: green selling, gold at the goal, orange after 5 PM, slate once the day is closed.
- No goal set = no ring, Sarry alone as before. Hide money on = no percent in words.

## Why
- Mikkei likes the current look; the ring is the one idea from D that adds information (how far to the goal), not only style.
- It takes Sarry's existing spot (64 → 70 dp), so the week strip still fits.
- No new library: the ring is one SVG (`stroke-dasharray`), Sarry sits on top with `OverlapWidget`.
- Rings on Close the day / Streak: later, after the phone check.

---
date: 2026-11-06
---
# Look choices: equal tiles with a cartoon and the word

## Question
The Settings regroup turned Theme and Text size into plain text chips. Mikkei: it feels wrong and would be hard to find. Then the first fix (cartoon inside a pill) looked odd: pills wrapped onto a second line, and the white disc behind the cartoon on the green pill came out as a white square. How should the choices look?

## Options
1. Words only (what it was). Compact, but you have to read every chip.
2. Cartoon + word inside pills (tried first). The pills wrap, and a white disc on a filled pill is fragile.
3. Horizontal scroll row. Fixes wrapping, but hides choices off-screen and fights the page's own scrolling.
4. Segmented bar (joined slots). Compact, but the words must be cut (Extra large → XL).
5. Equal tiles, one row each: cartoon on top, word under it.

## Decision
Option 5 (`LookTile` in `settings.tsx`). Theme = 3 tiles, Text size = 4 tiles, each `flex: 1`. Chosen = green border + light green fill + a small tick (not color alone). The `text-size` cartoon is drawn bigger on each size. No white disc: a tinted fill lets the cartoon show as it is. Language chips stay words.

## Why
Every choice is visible at once and nothing wraps. Big tap targets, easy at Extra large text (the word shrinks a little instead of wrapping). Cartoon names the thing ([[Icon rule - cartoon names a thing, mark does an action]]).

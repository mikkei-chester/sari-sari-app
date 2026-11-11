---
date: 2026-11-05
---
# Receipt in dark mode: a deep green glow

## Question
Phone screenshot: the "Sold" receipt in dark mode looked weird: a dark card on a bright full-screen green, and a glaring white Done button.

## Options
- Keep the bright green and lighten the card (breaks dark mode).
- In dark mode only: a deep green glow behind (`Gradient tone="night"`: greenBg → background) and a normal green Done button.

## Decision
The second. Light mode is unchanged.

## Why
A full screen of bright green is right on a white page but harsh at night; the glow keeps "money in = green" without the glare.

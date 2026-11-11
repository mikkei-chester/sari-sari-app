---
date: 2026-11-05
---
# Darker dark mode background

## Question
On a phone screenshot of Home in dark mode, cards barely stood out from the background (#262A28 on #1B1E1D). Lift the cards or darken the background?

## Options
- Lighter cards: but `greyBg` (#2C302E) tints sit on cards and would disappear.
- Darker background: cards and tints keep their relationship.

## Decision
Background `#161918` (was `#1B1E1D`), still dark grey, never black. Also: "Low stock (0)" chip grey (red only when something is low), the setup progress track uses `divider` so its empty part shows.

## Why
One token change makes every card stand out, without touching the colors inside cards.

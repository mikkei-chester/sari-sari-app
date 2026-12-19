---
date: 2026-12-19
---
# Choose your own Home tools

## Question
Mikkei: customize your own quick tools, and make Train Snap easy to reach.

## Options
- One fixed order for everyone (before: [[Home tools - daily ones up front, Add Item first only for a new store]]).
- Choose the 5 in All tools, with numbered tiles.
- Drag the tiles on Home.

## Decision
Choose in All tools → **Choose Home tools**: tap tiles on and off, the number is the place on Home. Save needs exactly 5. "Use Sarry's 5" goes back to the old order (setting `home_tools` removed), where a new store still gets Add item first.
- Nothing leaves All tools ([[Keep all fast operations on Home]]).
- In Simple mode a chosen money tool is hidden and the next tool fills its place.
- Train Snap is a tool now (not in Expo Go). An item's Snap photos sheet has "Train this item".

## Why
Tapping is easier than dragging with one hand, and dragging needs more code. Always 5 keeps the two rows of Home full.

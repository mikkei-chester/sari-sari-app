---
date: 2026-10-29
---
# Photo coach now, auto-calibrate after 1.8

## Question
Step 3 of [[Snap that calibrates itself]] had two parts: a photo coach and auto-calibrate (Snap changes its own sure / clear numbers when photos change). Which goes into Sunday's 1.8 build?

## Options
1. Both now.
2. Photo coach now, auto-calibrate after 1.8 is tested in the store.

## Decision
Option 2.

## Why
- The coach only shows advice; it never changes how Snap sells. It's safe to add 3 days before the build.
- Auto-calibrate would quietly change when Snap sells, at the same time as ask mode, earned auto-sell and "Not an item", all untested. If something goes wrong, we couldn't tell which part caused it.
- With few photos, Calibrate can push the sure line very high ([[Snap test]] suggested 0.45 from 30 photos). Then items Snap "knows" would never sell by themselves, which looks like the bug Mikkei already hit ("why is it unsure when 5 was reached?").
- After 1.8: auto-calibrate that can only be stricter than the defaults, with a cap, once real store numbers exist.

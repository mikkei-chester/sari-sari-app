---
date: 2026-10-28
status: decided
---
# Snap learns from confirmed sales

## Question
How does Snap get better without anyone taking more photos?

## Options
- A: Only the photos I take on the product screen.
- B: Every snap is kept.
- C: Only snaps where a person tapped the right product (confirmed), capped per product.

## Decision
C (Mikkei picked "learns from every sale"). `learnFromSnap` saves the 224 px snap + its numbers as a learned photo (`snap_photos.learned = 1`), max 7 per product, oldest replaced (since 2026-12-19 the least useful one: [[Snap keeps different photos and remembers mix-ups]]). Auto-sells and "None of these" are NOT learned from. My own photos are never removed by it.

## Why
Real store light and angles teach it most. Only confirmed snaps, so a wrong guess can't train it wrong. The cap keeps old looks (a new packaging) from piling up.

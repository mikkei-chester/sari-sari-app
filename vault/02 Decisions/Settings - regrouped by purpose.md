---
date: 2026-11-06
status: both steps built, not tested on the phone
---
# Settings - regrouped by purpose

## Question
Settings was one very long scroll (about 12 sections, in the order they were built). The Preview sat at the bottom, far from Text size; Setup guide and the tour sat under Lock & PIN; Theme, Text size and Language were tall radio lists.

## Options
- **A: hub + small pages** (rows with current values, each opening its own page): easiest to scan, but more taps and many new screens.
- **B: one page, regrouped.**

## Decision
B (Mikkei's pick), in two steps.
1. **Built:** new order Store, Sarado muna, Look, Home, Simple mode, Sarry, Reminders, Scanning, Safety and data, Help. Look = chips for Theme, Text size and Language (the chosen theme's one-line explanation shows under it), with the Preview inside the card under Text size. Backup, Lock & PIN and the GCash helper share Safety and data. Setup guide and the tour moved to Help. Nothing removed.
2. **Built:** Snap switches and the "Not an item" photos moved to their own screen (`snap-settings.tsx`), one Snap row under Scanning opens it. The Snap row is hidden in Expo Go, like the switches were.

## Why
Group by how often and why you open it; keep a setting next to what shows its effect.

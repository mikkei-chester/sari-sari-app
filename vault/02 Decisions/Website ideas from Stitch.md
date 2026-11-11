---
date: 2026-10-30
---
# Website ideas from Stitch

## Question
Stitch made a desktop + mobile version of the site from [[Stitch prompt - website]] (project "Sarry App Marketing Site"). What do we take?

## Options
- **A: Ours + Stitch's best bits**: keep the store window, demo, real screenshots, sky; borrow Stitch's layouts.
- **B: Stitch's lighter day story**: small drawn UI cards instead of phone screenshots.
- Language: Taglish touches / English only / full Taglish.

## Decision
Mikkei picked **A** and **English only for now** (2026-10-30). Built:
- Day story moments as white cards with a colored top edge per time of day, a time pill and a short label (Market run, Rush hour, Quiet afternoon, Closing time).
- The real utang reminder under the listahan, word for word from the app (`src/i18n/en.ts` `utang.remindMessage`): "Hi Mang Ben! Paalala lang po: ... Salamat po!" (it's what Sarry really sends, so it stays as is).
- Promises as 4 cards, "Easy for everyone" as a 2 x 2 grid, install steps as 3 cards, Questions as cards with a drawn arrow.

Not taken (made up or against our rules): "25,000+ / thousands of owners", "v2.4 APK 12.4 MB", "Android 8.0 / 2GB RAM", "close the day in 60 seconds", Google Play buttons, Terms of Service, "Libre", eyebrow labels, dropping the store window + demo on mobile.

## Why
B would hide the real app behind drawings; the real screenshots are the proof. Stitch's layouts are tidier, so we took those. Taglish can come with the Tagalog version later.

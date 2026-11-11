---
date: 2026-10-31
---
# Impeccable and Emil as read-only checklists for the app

## Question
Mikkei asked to use Emil Kowalski's skills and Impeccable to find what can be better in the app. Both were set up for the website only ([[Website - plain HTML with Impeccable and Playwright]], [[Emil Kowalski motion skills for the website]]). Is that okay?

## Options
1. Install them for the app. They'd fire on app screens and can give advice that conflicts with [[sarry-design]].
2. Keep them out of the app completely, and miss useful checks.
3. Read their checklists for an audit, and apply only what fits.

## Decision
Option 3. Nothing installed, no design hook, and Impeccable's downloaded program isn't run on the app. `animate-expo` stays not installed. [[sarry-design]] and Mikkei's motion rules win any conflict.

**Used:** Emil's "how often is this seen?" rule, short durations, nothing growing from size 0, edge cases handled quietly. Impeccable's native audit: labels, plain errors, keeping typed work.

**Skipped:** Material 3 components, Dynamic Color, tablet layouts (Sarry has its own look and is a portrait phone app), springs, Emil's stagger and bounce ideas, more decorative motion.

## Why
Their value is a second pair of eyes. Sarry's look and counter speed are already decided, and Mikkei dislikes springy, looping motion, so a code audit shouldn't reopen those. Neither skill has seen the screens yet: they need phone screenshots to judge how anything really looks.

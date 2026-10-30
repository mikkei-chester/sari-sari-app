---
date: 2026-10-30
---
# Emil Kowalski's motion skills for the website

## Question
Mikkei asked to install Emil Kowalski's skills and do more magic. Which ones, where, and how do they sit next to Impeccable?

## Options
- `npx skills add emilkowalski/skills` (all 17 skills, runs a remote installer).
- Copy only the web motion skills by hand, after reading them.

## Decision
Copied by hand from `github.com/emilkowalski/skills` (MIT, commit `a81dbca`) into `website/.claude/skills/`: `emil-design-eng`, `animate`, `review-animations`, `find-animation-opportunities`. Website only, like Impeccable, so they never fire on the app. Not installed: Swift, Sonner and React Native ones. `animate-expo` is a candidate for the app later, if [[sarry-design]] agrees.

## Why
Impeccable decides how the site looks; Emil's skills decide how it moves, so they don't give mixed advice. His rule "reject most candidates" keeps motion from getting out of hand: no fade-ins on every section.

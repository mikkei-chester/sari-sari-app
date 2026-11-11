---
date: 2026-10-29
---
# Website: plain HTML, Impeccable + Playwright CLI

## Question
Who is the website for, what do we build it with, and which design tools do we add?

## Options
- **Audience:** store owners (download), a portfolio, or both.
- **Build:** a framework (Next, Astro…) or plain HTML + CSS.
- **Tools Mikkei found:** Playwright CLI, Impeccable, Taste skill, awesome-design-md.

## Decision
- **For store owners** browsing about the app (and anyone curious). The portfolio is for Mikkei's own portfolio site later.
- **Plain HTML + CSS** in `website/` (`index.html`, `privacy.html`, `styles.css`). No build step, easy to read.
- Looks like the app: colors, fonts and icons come from `design/DESIGN.md` and `src/icons/cartoonIcons.ts` (`website/scripts/make-icons.mjs`).
- **Playwright CLI** installed (global `@playwright/cli`, skill in `.claude/skills/playwright-cli/`): Claude screenshots the site at phone + desktop widths, light + dark.
- **Impeccable** (web design skill) copied **by hand into `website/.claude/skills/`**: it only applies to the website, no design hook (it would fire on the app's screens too), usage data off (`website/.impeccable/config.json`). [[sarry-design]] stays the boss for the app.
- **Skipped:** Taste skill (does the same job as Impeccable, two design skills give mixed advice) and awesome-design-md (other brands' looks; Sarry has its own DESIGN.md).

## Why
Store owners need: what it does, that it works offline, how to install an APK. Plain HTML is enough for one page and Mikkei can edit it. Playwright lets Claude check the page without Mikkei sending screenshots.
